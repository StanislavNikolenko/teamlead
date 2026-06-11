import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import { useAppStore } from '../store/useAppStore';
import type { IssueViewModel } from '../types/jira';

interface FixPriorityModalProps {
  issue: IssueViewModel | null;
  open: boolean;
  onClose: () => void;
}

export function FixPriorityModal({ issue, open, onClose }: FixPriorityModalProps) {
  const { priorityLoading, updatePriorityOptimistic } = useAppStore();

  const handleUpdate = async (priorityName: 'Medium' | 'High') => {
    if (!issue) return;
    await updatePriorityOptimistic(issue.key, priorityName);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Raise priority for {issue?.key}</DialogTitle>
      <DialogContent>
        <Alert severity="warning" sx={{ mb: 2 }}>
          This issue has low priority but the deadline is within 7 days.
        </Alert>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Current priority: <strong>{issue?.priority ?? 'None'}</strong>
          {issue?.dueDate && (
            <>
              {' '}
              · Due date: <strong>{issue.dueDate}</strong>
            </>
          )}
        </Typography>

        <Stack direction="row" spacing={2}>
          <Button
            variant="outlined"
            fullWidth
            disabled={priorityLoading.status === 'loading'}
            onClick={() => handleUpdate('Medium')}
          >
            Set to Medium
          </Button>
          <Button
            variant="contained"
            color="warning"
            fullWidth
            disabled={priorityLoading.status === 'loading'}
            onClick={() => handleUpdate('High')}
          >
            Set to High
          </Button>
        </Stack>

        {priorityLoading.status === 'loading' && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
            <CircularProgress size={24} />
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
      </DialogActions>
    </Dialog>
  );
}
