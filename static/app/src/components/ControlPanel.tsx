import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { ConfirmDialog } from './ConfirmDialog';

export function ControlPanel() {
  const {
    projects,
    selectedProjectKey,
    stats,
    projectsLoading,
    autoAssignLoading,
    selectProject,
    autoAssignUnassigned,
  } = useAppStore();

  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleAutoAssign = async () => {
    setConfirmOpen(false);
    await autoAssignUnassigned();
  };

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <FormControl fullWidth size="small" disabled={projectsLoading.status === 'loading'}>
              <InputLabel id="project-select-label">Project</InputLabel>
              <Select
                labelId="project-select-label"
                label="Project"
                value={selectedProjectKey ?? ''}
                onChange={(e) => selectProject(e.target.value)}
              >
                {projects.map((project) => (
                  <MenuItem key={project.id} value={project.key}>
                    {project.name} ({project.key})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {projectsLoading.status === 'error' && (
              <Alert severity="error" sx={{ mt: 1 }}>
                {projectsLoading.error}
              </Alert>
            )}
          </Grid>

          <Grid item xs={12} md={5}>
            {stats ? (
              <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                <Stat label="Total" value={stats.totalIssues} />
                <Stat label="Unassigned" value={stats.unassignedCount} color="error.main" />
                <Stat
                  label="Low priority + deadline"
                  value={stats.lowPriorityDeadlineCount}
                  color="warning.main"
                />
                <Stat label="Problematic" value={stats.problematicCount} color="secondary.main" />
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Select a project to view statistics
              </Typography>
            )}
          </Grid>

          <Grid item xs={12} md={3}>
            <Button
              fullWidth
              variant="contained"
              color="secondary"
              startIcon={
                autoAssignLoading.status === 'loading' ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <AutoFixHighIcon />
                )
              }
              disabled={
                !selectedProjectKey ||
                !stats?.unassignedCount ||
                autoAssignLoading.status === 'loading'
              }
              onClick={() => setConfirmOpen(true)}
            >
              Auto-assign unassigned
            </Button>
          </Grid>
        </Grid>
      </CardContent>

      <ConfirmDialog
        open={confirmOpen}
        title="Auto-assign unassigned issues?"
        message={`This will randomly assign ${stats?.unassignedCount ?? 0} unassigned issue(s) to active project members with the lowest workload.`}
        confirmLabel="Assign"
        onConfirm={handleAutoAssign}
        onCancel={() => setConfirmOpen(false)}
      />
    </Card>
  );
}

function Stat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h6" color={color ?? 'text.primary'}>
        {value}
      </Typography>
    </Box>
  );
}
