import AssignmentIcon from '@mui/icons-material/Assignment';
import GroupIcon from '@mui/icons-material/Group';
import {
  AppBar,
  Box,
  Container,
  Snackbar,
  Alert,
  Tab,
  Tabs,
  Toolbar,
  Typography,
} from '@mui/material';
import { useEffect } from 'react';
import { ControlPanel } from './components/ControlPanel';
import { IssuesTable } from './components/IssuesTable';
import { TeamTab } from './components/TeamTab';
import { useAppStore } from './store/useAppStore';

export default function App() {
  const { activeTab, setActiveTab, loadProjects, snackbar, hideSnackbar } = useAppStore();

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
      <AppBar position="static" elevation={0}>
        <Toolbar>
          <AssignmentIcon sx={{ mr: 1.5 }} />
          <Typography variant="h6" component="h1">
            Jira Project Assistant
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 3 }}>
        <ControlPanel />

        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={activeTab} onChange={(_, value) => setActiveTab(value)}>
            <Tab icon={<AssignmentIcon />} iconPosition="start" label="Tasks" />
            <Tab icon={<GroupIcon />} iconPosition="start" label="Team" />
          </Tabs>
        </Box>

        {activeTab === 0 && <IssuesTable />}
        {activeTab === 1 && <TeamTab />}
      </Container>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={hideSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={hideSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
