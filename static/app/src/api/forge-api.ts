import { invoke } from '@forge/bridge';
import type {
  ApiResponse,
  AutoAssignResult,
  GetIssuesResponse,
  GetMembersResponse,
  GetProjectsResponse,
} from '../types/jira';

async function callResolver<T>(
  name: string,
  payload?: Record<string, string | number | boolean>,
): Promise<T> {
  const response = (await invoke(name, payload)) as ApiResponse<T>;

  if (!response.success) {
    throw new Error(response.error);
  }

  return response.data;
}

export const forgeApi = {
  getProjects: () => callResolver<GetProjectsResponse>('getProjects'),

  getIssues: (projectKey: string) =>
    callResolver<GetIssuesResponse>('getIssues', { projectKey }),

  getMembers: (projectKey: string, issueKey?: string) =>
    callResolver<GetMembersResponse>('getMembers', {
      projectKey,
      ...(issueKey ? { issueKey } : {}),
    }),

  assignIssue: (issueKey: string, accountId: string) =>
    callResolver<{ issueKey: string }>('assignIssue', { issueKey, accountId }),

  updatePriority: (issueKey: string, priorityName: 'Medium' | 'High') =>
    callResolver<{ issueKey: string; priority: string }>('updatePriority', {
      issueKey,
      priorityName,
    }),

  autoAssignUnassigned: (projectKey: string) =>
    callResolver<AutoAssignResult>('autoAssignUnassigned', { projectKey }),
};
