export interface JiraUser {
  accountId: string;
  displayName: string;
  emailAddress?: string;
  active: boolean;
  avatarUrls?: Record<string, string>;
}

export interface JiraStatus {
  id: string;
  name: string;
  statusCategory?: {
    key: string;
    name: string;
  };
}

export interface JiraPriority {
  id: string;
  name: string;
}

export interface JiraProject {
  id: string;
  key: string;
  name: string;
}

export interface JiraIssueFields {
  summary: string;
  status: JiraStatus;
  assignee: JiraUser | null;
  priority: JiraPriority | null;
  duedate: string | null;
  updated: string;
  created: string;
}

export interface JiraIssue {
  id: string;
  key: string;
  fields: JiraIssueFields;
}

export interface JiraSearchResponse {
  issues: JiraIssue[];
  total: number;
  startAt: number;
  maxResults: number;
}

export interface JiraProjectRoleActors {
  actors: Array<{
    id: number;
    displayName: string;
    type: string;
    actorUser?: JiraUser;
    name?: string;
  }>;
}

export interface ProjectMember {
  accountId: string;
  displayName: string;
  active: boolean;
  avatarUrl?: string;
  assignedTaskCount: number;
  activityScore: number;
}

export type IssueProblemType = 'unassigned' | 'low_priority_deadline' | null;

export interface IssueViewModel {
  id: string;
  key: string;
  summary: string;
  status: string;
  assignee: string | null;
  assigneeId: string | null;
  priority: string | null;
  priorityId: string | null;
  dueDate: string | null;
  problemType: IssueProblemType;
}

export interface ProjectStats {
  totalIssues: number;
  unassignedCount: number;
  lowPriorityDeadlineCount: number;
  problematicCount: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
}

export interface GetProjectsResponse {
  projects: JiraProject[];
}

export interface GetIssuesResponse {
  issues: IssueViewModel[];
  stats: ProjectStats;
}

export interface GetMembersResponse {
  members: ProjectMember[];
}

export interface AssignIssuePayload {
  issueKey: string;
  accountId: string;
}

export interface UpdatePriorityPayload {
  issueKey: string;
  priorityName: 'Medium' | 'High';
}

export interface AutoAssignPayload {
  projectKey: string;
}

export interface AutoAssignResult {
  assignedCount: number;
  details: Array<{ issueKey: string; assigneeName: string }>;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: string;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
