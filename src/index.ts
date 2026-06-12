import Resolver from '@forge/resolver';
import {
  assignIssue,
  autoAssignUnassigned,
  calculateStats,
  fetchProjectIssues,
  fetchProjectMembers,
  fetchProjects,
  toIssueViewModel,
  updateIssuePriority,
} from './services/jira-api';
import type {
  ApiResponse,
  AssignIssuePayload,
  AutoAssignPayload,
  AutoAssignResult,
  GetIssuesResponse,
  GetMembersResponse,
  GetProjectsResponse,
  UpdatePriorityPayload,
} from './types/jira';

const resolver = new Resolver();

function success<T>(data: T): ApiResponse<T> {
  return { success: true, data };
}

function failure(error: unknown): ApiResponse<never> {
  const message = error instanceof Error ? error.message : 'Unknown error occurred';
  console.error(message, error);
  return { success: false, error: message };
}

resolver.define('getProjects', async () => {
  try {
    const projects = await fetchProjects();
    return success<GetProjectsResponse>({ projects });
  } catch (error) {
    return failure(error);
  }
});

resolver.define('getIssues', async ({ payload }: { payload: { projectKey: string } }) => {
  try {
    const rawIssues = await fetchProjectIssues(payload.projectKey);
    const issues = rawIssues.map(toIssueViewModel);
    const stats = calculateStats(issues);
    return success<GetIssuesResponse>({ issues, stats });
  } catch (error) {
    return failure(error);
  }
});

resolver.define(
  'getMembers',
  async ({ payload }: { payload: { projectKey: string; issueKey?: string } }) => {
    try {
      const rawIssues = await fetchProjectIssues(payload.projectKey);
      const issues = rawIssues.map(toIssueViewModel);
      const members = await fetchProjectMembers(
        payload.projectKey,
        issues,
        payload.issueKey,
      );
      return success<GetMembersResponse>({ members });
    } catch (error) {
      return failure(error);
    }
  },
);

resolver.define('assignIssue', async ({ payload }: { payload: AssignIssuePayload }) => {
  try {
    await assignIssue(payload.issueKey, payload.accountId);
    return success({ issueKey: payload.issueKey });
  } catch (error) {
    return failure(error);
  }
});

resolver.define('updatePriority', async ({ payload }: { payload: UpdatePriorityPayload }) => {
  try {
    await updateIssuePriority(payload.issueKey, payload.priorityName);
    return success({ issueKey: payload.issueKey, priority: payload.priorityName });
  } catch (error) {
    return failure(error);
  }
});

resolver.define('autoAssignUnassigned', async ({ payload }: { payload: AutoAssignPayload }) => {
  try {
    const rawIssues = await fetchProjectIssues(payload.projectKey);
    const issues = rawIssues.map(toIssueViewModel);
    const members = await fetchProjectMembers(payload.projectKey, issues);
    const result = await autoAssignUnassigned(payload.projectKey, issues, members);
    return success<AutoAssignResult>(result);
  } catch (error) {
    return failure(error);
  }
});

export const handler = resolver.getDefinitions();
