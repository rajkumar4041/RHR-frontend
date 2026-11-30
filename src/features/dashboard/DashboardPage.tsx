import { Box, Button, Stack, Typography } from '@mui/material';
import EventNoteIcon from '@mui/icons-material/EventNoteOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTimeOutlined';
import CampaignIcon from '@mui/icons-material/CampaignOutlined';
import { useNavigate } from 'react-router-dom';
import { DashboardCalendar } from '@/features/calendar/DashboardCalendar';
import { useHome } from './dashboardApi';
import { WelcomeHero } from './widgets/WelcomeHero';
import { PunchCard } from './widgets/PunchCard';
import { PeopleWidget } from './widgets/PeopleWidget';
import { NewJoinersWidget } from './widgets/NewJoinersWidget';
import { LeaveBalanceWidget } from './widgets/LeaveBalanceWidget';
import { QuickLinksWidget } from './widgets/QuickLinksWidget';
import { WidgetCard } from './widgets/WidgetCard';

function AttendanceActions() {
  const navigate = useNavigate();
  return (
    <WidgetCard title="Attendance & leave" dense>
      <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
        <Button variant="outlined" startIcon={<EventNoteIcon />} onClick={() => navigate('/leave')}>
          Apply leave
        </Button>
        <Button variant="outlined" startIcon={<AccessTimeIcon />} onClick={() => navigate('/attendance')}>
          View attendance
        </Button>
      </Stack>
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
  const { data: home } = useHome();

  return (
    <Stack spacing={2.5}>
      <WelcomeHero home={home} />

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
          <DashboardCalendar />
          <AttendanceActions />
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
