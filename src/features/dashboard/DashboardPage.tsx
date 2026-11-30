import { useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import EventNoteIcon from '@mui/icons-material/EventNoteOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTimeOutlined';
import EditCalendarIcon from '@mui/icons-material/EditCalendarOutlined';
import HomeWorkIcon from '@mui/icons-material/HomeWorkOutlined';
import CampaignIcon from '@mui/icons-material/CampaignOutlined';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { DashboardCalendar } from '@/features/calendar/DashboardCalendar';
import { RegularizeDialog } from '@/features/attendance/RegularizeDialog';
import { WfhDialog } from '@/features/attendance/WfhDialog';
import { useHome } from './dashboardApi';
import { WelcomeHero } from './widgets/WelcomeHero';
import { PunchCard } from './widgets/PunchCard';
import { PeopleWidget } from './widgets/PeopleWidget';
import { NewJoinersWidget } from './widgets/NewJoinersWidget';
import { LeaveBalanceWidget } from './widgets/LeaveBalanceWidget';
import { QuickLinksWidget } from './widgets/QuickLinksWidget';
import { AdminStats } from './widgets/AdminStats';
import { WidgetCard } from './widgets/WidgetCard';

function AttendanceActions({ employeeId }: { employeeId?: string | null }) {
  const navigate = useNavigate();
  const [regularizeOpen, setRegularizeOpen] = useState(false);
  const [wfhOpen, setWfhOpen] = useState(false);
  return (
    <WidgetCard title="Attendance & leave" dense>
      <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
        <Button variant="outlined" startIcon={<EventNoteIcon />} onClick={() => navigate('/leave')}>
          Apply leave
        </Button>
        <Button variant="outlined" startIcon={<EditCalendarIcon />} onClick={() => setRegularizeOpen(true)}>
          Regularize
        </Button>
        <Button variant="outlined" startIcon={<HomeWorkIcon />} onClick={() => setWfhOpen(true)}>
          Work from home
        </Button>
        <Button variant="outlined" startIcon={<AccessTimeIcon />} onClick={() => navigate('/attendance')}>
          View attendance
        </Button>
      </Stack>
      <RegularizeDialog open={regularizeOpen} employeeId={employeeId} onClose={() => setRegularizeOpen(false)} />
      <WfhDialog open={wfhOpen} employeeId={employeeId} onClose={() => setWfhOpen(false)} />
    </WidgetCard>
  );
}

function Announcements() {
  return (
    <WidgetCard title="Announcements">
      <Stack alignItems="center" spacing={1} sx={{ py: 3, color: 'text.secondary' }}>
        <CampaignIcon fontSize="large" />
        <Typography variant="body2">No announcements right now.</Typography>
      </Stack>
    </WidgetCard>
  );
}

export function DashboardPage() {
  const isPlatformAdmin = useAuthStore((s) => s.user?.platformAdmin ?? false);
  const { data: home } = useHome();

  // The platform owner has no company context — send them to the platform console.
  if (isPlatformAdmin) {
    return <Navigate to="/platform" replace />;
  }

  return (
    <Stack spacing={2.5}>
      <WelcomeHero home={home} />

      <AdminStats />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1.1fr 1fr 1fr' },
          gap: 2.5,
          alignItems: 'start',
        }}
      >
        <Stack spacing={2.5}>
          <PunchCard home={home} />
          <DashboardCalendar employeeId={home?.employeeId} />
          <AttendanceActions employeeId={home?.employeeId} />
        </Stack>

        <Stack spacing={2.5}>
          <LeaveBalanceWidget home={home} />
          <NewJoinersWidget home={home} />
          <Announcements />
        </Stack>

        <Stack spacing={2.5}>
          <PeopleWidget home={home} />
          <QuickLinksWidget />
        </Stack>
      </Box>
    </Stack>
  );
}
