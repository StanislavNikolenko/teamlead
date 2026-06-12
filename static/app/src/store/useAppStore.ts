import { create } from 'zustand';
import { forgeApi } from '../api/forge-api';
import type {
  ActionState,
  IssueViewModel,
  JiraProject,
  ProjectMember,
  ProjectStats,
} from '../types/jira';

interface AppState {
  projects: JiraProject[];
  selectedProjectKey: string | null;
  issues: IssueViewModel[];
  stats: ProjectStats | null;
  members: ProjectMember[];

  projectsLoading: ActionState;
  issuesLoading: ActionState;
  membersLoading: ActionState;
  assignLoading: ActionState;
  priorityLoading: ActionState;
  autoAssignLoading: ActionState;

  activeTab: number;
  snackbar: { open: boolean; message: string; severity: 'success' | 'error' | 'info' };

  setActiveTab: (tab: number) => void;
  loadProjects: () => Promise<void>;
  selectProject: (projectKey: string) => Promise<void>;
  loadIssues: () => Promise<void>;
  loadMembers: (issueKey?: string) => Promise<void>;
  assignIssueOptimistic: (issueKey: string, accountId: string, displayName: string) => Promise<void>;
  updatePriorityOptimistic: (issueKey: string, priorityName: 'Medium' | 'High') => Promise<void>;
  autoAssignUnassigned: () => Promise<void>;
  showSnackbar: (message: string, severity?: 'success' | 'error' | 'info') => void;
  hideSnackbar: () => void;
}

const idleState = (): ActionState => ({ status: 'idle', error: null });

const loadingState = (): ActionState => ({ status: 'loading', error: null });

const errorState = (error: string): ActionState => ({ status: 'error', error });

const successState = (): ActionState => ({ status: 'success', error: null });

function recalculateStats(issues: IssueViewModel[]): ProjectStats {
  const byStatus: Record<string, number> = {};
  const byPriority: Record<string, number> = {};
  let unassignedCount = 0;
  let lowPriorityDeadlineCount = 0;

  for (const issue of issues) {
    byStatus[issue.status] = (byStatus[issue.status] ?? 0) + 1;
    const priority = issue.priority ?? 'None';
    byPriority[priority] = (byPriority[priority] ?? 0) + 1;
    if (issue.problemType === 'unassigned') unassignedCount += 1;
    if (issue.problemType === 'low_priority_deadline') lowPriorityDeadlineCount += 1;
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

function updateIssueProblemType(issue: IssueViewModel): IssueViewModel {
  if (!issue.assigneeId) {
    return { ...issue, problemType: 'unassigned' };
  }

  const lowPriorities = new Set(['Low', 'Lowest', 'Trivial']);
  if (
    issue.dueDate &&
    issue.priority &&
    lowPriorities.has(issue.priority)
  ) {
    const daysUntil = Math.ceil(
      (new Date(issue.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
    );
    if (daysUntil <= 7 && daysUntil >= 0) {
      return { ...issue, problemType: 'low_priority_deadline' };
    }
  }

  return { ...issue, problemType: null };
}

export const useAppStore = create<AppState>((set, get) => ({
  projects: [],
  selectedProjectKey: null,
  issues: [],
  stats: null,
  members: [],

  projectsLoading: idleState(),
  issuesLoading: idleState(),
  membersLoading: idleState(),
  assignLoading: idleState(),
  priorityLoading: idleState(),
  autoAssignLoading: idleState(),

  activeTab: 0,
  snackbar: { open: false, message: '', severity: 'info' },

  setActiveTab: (tab) => set({ activeTab: tab }),

  showSnackbar: (message, severity = 'info') =>
    set({ snackbar: { open: true, message, severity } }),

  hideSnackbar: () =>
    set((state) => ({ snackbar: { ...state.snackbar, open: false } })),

  loadProjects: async () => {
    set({ projectsLoading: loadingState() });
    try {
      const { projects } = await forgeApi.getProjects();
      const selectedProjectKey = get().selectedProjectKey ?? projects[0]?.key ?? null;
      set({
        projects,
        selectedProjectKey,
        projectsLoading: successState(),
      });
      if (selectedProjectKey) {
        await get().selectProject(selectedProjectKey);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load projects';
      set({ projectsLoading: errorState(message) });
      get().showSnackbar(message, 'error');
    }
  },

  selectProject: async (projectKey) => {
    set({ selectedProjectKey: projectKey });
    await Promise.all([get().loadIssues(), get().loadMembers()]);
  },

  loadIssues: async () => {
    const projectKey = get().selectedProjectKey;
    if (!projectKey) return;

    set({ issuesLoading: loadingState() });
    try {
      const { issues, stats } = await forgeApi.getIssues(projectKey);
      set({ issues, stats, issuesLoading: successState() });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load issues';
      set({ issuesLoading: errorState(message) });
      get().showSnackbar(message, 'error');
    }
  },

  loadMembers: async (issueKey?: string) => {
    const projectKey = get().selectedProjectKey;
    if (!projectKey) return;

    set({ membersLoading: loadingState() });
    try {
      const { members } = await forgeApi.getMembers(projectKey, issueKey);
      set({ members, membersLoading: successState() });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load members';
      set({ membersLoading: errorState(message) });
      get().showSnackbar(message, 'error');
    }
  },

  assignIssueOptimistic: async (issueKey, accountId, displayName) => {
    const previousIssues = get().issues;
    const optimisticIssues = previousIssues.map((issue) =>
      issue.key === issueKey
        ? updateIssueProblemType({
            ...issue,
            assignee: displayName,
            assigneeId: accountId,
            problemType: null,
          })
        : issue,
    );

    set({
      issues: optimisticIssues,
      stats: recalculateStats(optimisticIssues),
      assignLoading: loadingState(),
    });

    try {
      await forgeApi.assignIssue(issueKey, accountId);
      set({ assignLoading: successState() });
      get().showSnackbar(`Issue ${issueKey} assigned to ${displayName}`, 'success');
      await get().loadIssues();
      await get().loadMembers();
    } catch (error) {
      set({
        issues: previousIssues,
        stats: recalculateStats(previousIssues),
        assignLoading: errorState(
          error instanceof Error ? error.message : 'Failed to assign issue',
        ),
      });
      get().showSnackbar(
        error instanceof Error ? error.message : 'Failed to assign issue',
        'error',
      );
    }
  },

  updatePriorityOptimistic: async (issueKey, priorityName) => {
    const previousIssues = get().issues;
    const optimisticIssues = previousIssues.map((issue) =>
      issue.key === issueKey
        ? updateIssueProblemType({
            ...issue,
            priority: priorityName,
            problemType: null,
          })
        : issue,
    );

    set({
      issues: optimisticIssues,
      stats: recalculateStats(optimisticIssues),
      priorityLoading: loadingState(),
    });

    try {
      await forgeApi.updatePriority(issueKey, priorityName);
      set({ priorityLoading: successState() });
      get().showSnackbar(`Issue ${issueKey} priority updated to ${priorityName}`, 'success');
      await get().loadIssues();
    } catch (error) {
      set({
        issues: previousIssues,
        stats: recalculateStats(previousIssues),
        priorityLoading: errorState(
          error instanceof Error ? error.message : 'Failed to update priority',
        ),
      });
      get().showSnackbar(
        error instanceof Error ? error.message : 'Failed to update priority',
        'error',
      );
    }
  },

  autoAssignUnassigned: async () => {
    const projectKey = get().selectedProjectKey;
    if (!projectKey) return;

    set({ autoAssignLoading: loadingState() });
    try {
      const result = await forgeApi.autoAssignUnassigned(projectKey);
      set({ autoAssignLoading: successState() });
      get().showSnackbar(
        `Auto-assigned ${result.assignedCount} issue(s)`,
        'success',
      );
      await get().loadIssues();
      await get().loadMembers();
    } catch (error) {
      set({
        autoAssignLoading: errorState(
          error instanceof Error ? error.message : 'Auto-assign failed',
        ),
      });
      get().showSnackbar(
        error instanceof Error ? error.message : 'Auto-assign failed',
        'error',
      );
    }
  },
}));
