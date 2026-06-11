import {
  Alert,
  Avatar,
  Box,
  Chip,
  CircularProgress,
  LinearProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useAppStore } from '../store/useAppStore';

export function TeamTab() {
  const { members, membersLoading } = useAppStore();

  if (membersLoading.status === 'loading' && members.length === 0) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (membersLoading.status === 'error') {
    return <Alert severity="error">{membersLoading.error}</Alert>;
  }

  if (members.length === 0) {
    return (
      <Alert severity="info">
        No project members found. Make sure a project is selected.
      </Alert>
    );
  }

  return (
    <TableContainer component={Paper}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Member</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="center">Assigned tasks</TableCell>
            <TableCell>Activity</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {members.map((member) => (
            <TableRow key={member.accountId}>
              <TableCell>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Avatar src={member.avatarUrl} sx={{ width: 32, height: 32 }}>
                    {member.displayName[0]}
                  </Avatar>
                  <Typography variant="body2">{member.displayName}</Typography>
                </Box>
              </TableCell>
              <TableCell>
                <Chip
                  label={member.active ? 'Active' : 'Inactive'}
                  size="small"
                  color={member.active ? 'success' : 'default'}
                />
              </TableCell>
              <TableCell align="center">
                <Typography variant="body2" fontWeight="bold">
                  {member.assignedTaskCount}
                </Typography>
              </TableCell>
              <TableCell sx={{ minWidth: 200 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LinearProgress
                    variant="determinate"
                    value={member.activityScore}
                    sx={{ flex: 1, height: 8, borderRadius: 1 }}
                  />
                  <Typography variant="caption" sx={{ minWidth: 36 }}>
                    {member.activityScore}%
                  </Typography>
                </Box>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
