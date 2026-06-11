import BuildIcon from '@mui/icons-material/Build';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { IssueViewModel } from '../types/jira';
import { FixAssigneeModal } from './FixAssigneeModal';
import { FixPriorityModal } from './FixPriorityModal';

function getRowSx(issue: IssueViewModel) {
  if (issue.problemType === 'unassigned') {
    return { backgroundColor: 'error.light', '&:hover': { backgroundColor: 'error.main', color: 'white' } };
  }
  if (issue.problemType === 'low_priority_deadline') {
    return { backgroundColor: 'warning.light', '&:hover': { backgroundColor: 'warning.main' } };
  }
  return {};
}

export function IssuesTable() {
  const { issues, issuesLoading } = useAppStore();
  const [assigneeIssue, setAssigneeIssue] = useState<IssueViewModel | null>(null);
  const [priorityIssue, setPriorityIssue] = useState<IssueViewModel | null>(null);

  if (issuesLoading.status === 'loading' && issues.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (issuesLoading.status === 'error') {
    return <Alert severity="error">{issuesLoading.error}</Alert>;
  }

  return (
    <>
      <Box sx={{ mb: 2, display: 'flex', gap: 2, alignItems: 'center' }}>
        <Chip label="Unassigned" size="small" sx={{ bgcolor: 'error.light' }} />
        <Chip label="Low priority + close deadline" size="small" sx={{ bgcolor: 'warning.light' }} />
      </Box>

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Key</TableCell>
              <TableCell>Summary</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Assignee</TableCell>
              <TableCell>Priority</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {issues.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                    No issues found for this project
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              issues.map((issue) => (
                <TableRow key={issue.id} sx={getRowSx(issue)}>
                  <TableCell>
                    <strong>{issue.key}</strong>
                  </TableCell>
                  <TableCell>{issue.summary}</TableCell>
                  <TableCell>{issue.status}</TableCell>
                  <TableCell>{issue.assignee ?? '—'}</TableCell>
                  <TableCell>{issue.priority ?? '—'}</TableCell>
                  <TableCell align="right">
                    {issue.problemType && (
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<BuildIcon />}
                        onClick={() => {
                          if (issue.problemType === 'unassigned') {
                            setAssigneeIssue(issue);
                          } else {
                            setPriorityIssue(issue);
                          }
                        }}
                      >
                        Fix
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <FixAssigneeModal
        issue={assigneeIssue}
        open={Boolean(assigneeIssue)}
        onClose={() => setAssigneeIssue(null)}
      />
      <FixPriorityModal
        issue={priorityIssue}
        open={Boolean(priorityIssue)}
        onClose={() => setPriorityIssue(null)}
      />
    </>
  );
}
