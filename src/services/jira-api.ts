import api, { route } from '@forge/api';
import type {
  AutoAssignResult,
  IssueProblemType,
  IssueViewModel,
  JiraIssue,
  JiraPriority,
  JiraProject,
  JiraSearchResponse,
  JiraUser,
  ProjectMember,
  ProjectStats,
} from '../types/jira';

const ISSUE_FIELDS = [
  'summary',
  'status',
  'assignee',
  'priority',
  'duedate',
  'updated',
  'created',
].join(',');

const LOW_PRIORITIES = new Set(['Low', 'Lowest', 'Trivial']);
const DEADLINE_DAYS_THRESHOLD = 7;

function getJiraClient() {
  return api.asApp();
}

export async function fetchProjects(): Promise<JiraProject[]> {
  const response = await getJiraClient().requestJira(
    route`/rest/api/3/project/search?maxResults=50&orderBy=name`,
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch projects: ${response.status}`);
  }

  const data = (await response.json()) as { values: JiraProject[] };
  return data.values ?? [];
}

export async function fetchProjectIssues(projectKey: string): Promise<JiraIssue[]> {
  const jql = `project = "${projectKey}" ORDER BY updated DESC`;
  const allIssues: JiraIssue[] = [];
  const maxResults = 100;
  let nextPageToken: string | undefined;

  while (true) {
    const response = await getJiraClient().requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jql,
        maxResults,
        fields: ISSUE_FIELDS.split(','),
        ...(nextPageToken ? { nextPageToken } : {}),
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Failed to fetch issues: ${response.status} ${text}`);
    }

    const data = (await response.json()) as JiraSearchResponse;
    allIssues.push(...(data.issues ?? []));

    if (data.isLast || !data.nextPageToken) {
      break;
    }

    nextPageToken = data.nextPageToken;
  }

  return allIssues;
}

function daysUntil(dateStr: string): number {
  const due = new Date(dateStr);
  const now = new Date();
  const diffMs = due.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function detectProblemType(issue: JiraIssue): IssueProblemType {
  const { assignee, priority, duedate } = issue.fields;

  if (!assignee) {
    return 'unassigned';
  }

  if (
    duedate &&
    priority &&
    LOW_PRIORITIES.has(priority.name) &&
    daysUntil(duedate) <= DEADLINE_DAYS_THRESHOLD &&
    daysUntil(duedate) >= 0
  ) {
    return 'low_priority_deadline';
  }

  return null;
}

export function toIssueViewModel(issue: JiraIssue): IssueViewModel {
  return {
    id: issue.id,
    key: issue.key,
    summary: issue.fields.summary,
    status: issue.fields.status.name,
    assignee: issue.fields.assignee?.displayName ?? null,
    assigneeId: issue.fields.assignee?.accountId ?? null,
    priority: issue.fields.priority?.name ?? null,
    priorityId: issue.fields.priority?.id ?? null,
    dueDate: issue.fields.duedate,
    problemType: detectProblemType(issue),
  };
}

export function calculateStats(issues: IssueViewModel[]): ProjectStats {
  const byStatus: Record<string, number> = {};
  const byPriority: Record<string, number> = {};
  let unassignedCount = 0;
  let lowPriorityDeadlineCount = 0;

  for (const issue of issues) {
    byStatus[issue.status] = (byStatus[issue.status] ?? 0) + 1;
    const priority = issue.priority ?? 'None';
    byPriority[priority] = (byPriority[priority] ?? 0) + 1;

    if (issue.problemType === 'unassigned') {
      unassignedCount += 1;
    }
    if (issue.problemType === 'low_priority_deadline') {
      lowPriorityDeadlineCount += 1;
    }
  }

  return {
    totalIssues: issues.length,
    unassignedCount,
    lowPriorityDeadlineCount,
    problematicCount: unassignedCount + lowPriorityDeadlineCount,
    byStatus,
    byPriority,
  };
}

function buildMemberMap(users: JiraUser[]): Map<string, ProjectMember> {
  const memberMap = new Map<string, ProjectMember>();

  for (const user of users) {
    if (!memberMap.has(user.accountId)) {
      memberMap.set(user.accountId, {
        accountId: user.accountId,
        displayName: user.displayName,
        active: user.active,
        avatarUrl: user.avatarUrls?.['24x24'],
        assignedTaskCount: 0,
        activityScore: 0,
      });
    }
  }

  return memberMap;
}

async function fetchAssignableUsers(
  projectKey: string,
  issueKey?: string,
): Promise<JiraUser[]> {
  if (issueKey) {
    const issueResponse = await getJiraClient().requestJira(
      route`/rest/api/3/user/assignable/search?issueKey=${issueKey}&maxResults=100`,
    );

    if (issueResponse.ok) {
      const users = (await issueResponse.json()) as JiraUser[];
      if (users.length > 0) {
        return users;
      }
    }
  }

  const assignableResponse = await getJiraClient().requestJira(
    route`/rest/api/3/user/assignable/search?project=${projectKey}&maxResults=100`,
  );

  if (assignableResponse.ok) {
    const users = (await assignableResponse.json()) as JiraUser[];
    if (users.length > 0) {
      return users;
    }
  }

  const multiProjectResponse = await getJiraClient().requestJira(
    route`/rest/api/3/user/assignable/multiProjectSearch?projectKeys=${projectKey}&query=a&maxResults=100`,
  );

  if (multiProjectResponse.ok) {
    return (await multiProjectResponse.json()) as JiraUser[];
  }

  return [];
}

async function fetchMembersFromProjectRoles(projectKey: string): Promise<JiraUser[]> {
  const response = await getJiraClient().requestJira(
    route`/rest/api/3/project/${projectKey}/role`,
  );

  if (!response.ok) {
    return [];
  }

  const roles = (await response.json()) as Record<string, string>;
  const users: JiraUser[] = [];

  for (const roleUrl of Object.values(roles)) {
    const roleId = roleUrl.split('/').pop();
    if (!roleId) continue;

    const actorsResponse = await getJiraClient().requestJira(
      route`/rest/api/3/project/${projectKey}/role/${roleId}`,
    );

    if (!actorsResponse.ok) continue;

    const roleData = (await actorsResponse.json()) as {
      actors: Array<{
        type: string;
        actorUser?: JiraUser;
        displayName: string;
      }>;
    };

    for (const actor of roleData.actors) {
      if (actor.type === 'atlassian-user-role-actor' && actor.actorUser) {
        users.push(actor.actorUser);
      }
    }
  }

  return users;
}

export async function fetchProjectMembers(
  projectKey: string,
  issues: IssueViewModel[],
  issueKey?: string,
): Promise<ProjectMember[]> {
  let users = await fetchAssignableUsers(projectKey, issueKey);

  if (users.length === 0) {
    users = await fetchMembersFromProjectRoles(projectKey);
  }

  if (users.length === 0) {
    throw new Error('No assignable users found for this project');
  }

  const memberMap = buildMemberMap(users);

  for (const issue of issues) {
    if (issue.assigneeId && memberMap.has(issue.assigneeId)) {
      const member = memberMap.get(issue.assigneeId)!;
      member.assignedTaskCount += 1;
    }
  }

  for (const member of memberMap.values()) {
    const assignedIssues = issues.filter((i) => i.assigneeId === member.accountId);
    const recentUpdates = assignedIssues.filter((i) => {
      return true;
    }).length;

    member.activityScore = Math.min(
      100,
      member.assignedTaskCount * 10 + (member.active ? 20 : 0) + recentUpdates * 5,
    );
  }

  return Array.from(memberMap.values()).sort(
    (a, b) => b.assignedTaskCount - a.assignedTaskCount,
  );
}

export async function assignIssue(issueKey: string, accountId: string): Promise<void> {
  const response = await getJiraClient().requestJira(route`/rest/api/3/issue/${issueKey}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        assignee: { accountId },
      },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to assign issue: ${response.status} ${text}`);
  }
}

async function fetchPriorities(): Promise<JiraPriority[]> {
  const response = await getJiraClient().requestJira(route`/rest/api/3/priority`);

  if (!response.ok) {
    throw new Error(`Failed to fetch priorities: ${response.status}`);
  }

  return (await response.json()) as JiraPriority[];
}

export async function updateIssuePriority(
  issueKey: string,
  priorityName: 'Medium' | 'High',
): Promise<void> {
  const priorities = await fetchPriorities();
  const priority = priorities.find(
    (p) => p.name.toLowerCase() === priorityName.toLowerCase(),
  );

  if (!priority) {
    throw new Error(`Priority "${priorityName}" not found in Jira instance`);
  }

  const response = await getJiraClient().requestJira(route`/rest/api/3/issue/${issueKey}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        priority: { id: priority.id },
      },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Failed to update priority: ${response.status} ${text}`);
  }
}

export async function autoAssignUnassigned(
  projectKey: string,
  issues: IssueViewModel[],
  members: ProjectMember[],
): Promise<AutoAssignResult> {
  const activeMembers = members.filter((m) => m.active);
  if (activeMembers.length === 0) {
    throw new Error('No active project members available for assignment');
  }

  const unassigned = issues.filter((i) => i.problemType === 'unassigned');
  const details: AutoAssignResult['details'] = [];

  const sortedMembers = [...activeMembers].sort(
    (a, b) => a.assignedTaskCount - b.assignedTaskCount,
  );

  for (let i = 0; i < unassigned.length; i++) {
    const issue = unassigned[i];
    const member = sortedMembers[i % sortedMembers.length];
    await assignIssue(issue.key, member.accountId);
    member.assignedTaskCount += 1;
    details.push({ issueKey: issue.key, assigneeName: member.displayName });
  }

  return {
    assignedCount: details.length,
    details,
  };
}
