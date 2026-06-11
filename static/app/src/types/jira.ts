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

export interface JiraProject {
  id: string;
  key: string;
  name: string;
}

export interface ProjectMember {
  accountId: string;
  displayName: string;
  active: boolean;
  avatarUrl?: string;
  assignedTaskCount: number;
  activityScore: number;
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

export interface AutoAssignResult {
  assignedCount: number;
  details: Array<{ issueKey: string; assigneeName: string }>;
}

export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

export interface ActionState {
  status: LoadingState;
  error: string | null;
}
