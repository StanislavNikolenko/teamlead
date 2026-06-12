import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItemButton,
  ListItemAvatar,
  ListItemText,
  Typography,
} from '@mui/material';
import { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import type { IssueViewModel } from '../types/jira';

interface FixAssigneeModalProps {
  issue: IssueViewModel | null;
  open: boolean;
  onClose: () => void;
}

export function FixAssigneeModal({ issue, open, onClose }: FixAssigneeModalProps) {
  const { members, membersLoading, assignLoading, assignIssueOptimistic, loadMembers } =
    useAppStore();

  useEffect(() => {
    if (open && issue) {
      void loadMembers(issue.key);
    }
  }, [open, issue, loadMembers]);

  const activeMembers = members.filter((m) => m.active);
  const selectableMembers = activeMembers.length > 0 ? activeMembers : members;

  const handleSelect = async (accountId: string, displayName: string) => {
    if (!issue) return;
    await assignIssueOptimistic(issue.key, accountId, displayName);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Assign issue {issue?.key}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Select a project member to assign this unassigned issue.
        </Typography>

        {membersLoading.status === 'loading' && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress />
          </Box>
        )}

        {membersLoading.status === 'error' && (
          <Alert severity="error">{membersLoading.error}</Alert>
        )}

        {membersLoading.status !== 'loading' && selectableMembers.length === 0 && (
          <Alert severity="warning">No assignable project members found.</Alert>
        )}

        <List>
          {selectableMembers.map((member) => (
            <ListItemButton
              key={member.accountId}
              disabled={assignLoading.status === 'loading'}
              onClick={() => handleSelect(member.accountId, member.displayName)}
            >
              <ListItemAvatar>
                <Avatar src={member.avatarUrl}>{member.displayName[0]}</Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={member.displayName}
                secondary={`${member.assignedTaskCount} assigned task(s) · Activity: ${member.activityScore}%`}
              />
            </ListItemButton>
          ))}
        </List>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
      </DialogActions>
    </Dialog>
  );
}
