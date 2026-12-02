import { Box, Stack, Typography } from '@mui/material';
import CampaignIcon from '@mui/icons-material/CampaignOutlined';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { DashboardCalendar } from '@/features/calendar/DashboardCalendar';
import { useHome, type HomeData } from './dashboardApi';
import { WelcomeHero } from './widgets/WelcomeHero';
import { PunchCard } from './widgets/PunchCard';
import { PeopleWidget } from './widgets/PeopleWidget';
import { NewJoinersWidget } from './widgets/NewJoinersWidget';
import { LeaveBalanceWidget } from './widgets/LeaveBalanceWidget';
import { QuickLinksWidget } from './widgets/QuickLinksWidget';
import { AdminStats } from './widgets/AdminStats';
import { WidgetCard } from './widgets/WidgetCard';

function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <Box
      sx={{
        flex: 1,
        textAlign: 'center',
        p: 1.5,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Typography variant="h5" fontWeight={800} color="primary.main">
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

/** This month's applications by the current employee. */
function AttendanceSummary({ home }: { home?: HomeData }) {
  return (
    <WidgetCard title="Attendance & leave" dense>
      <Typography variant="caption" color="text.secondary">
        Applied this month
      </Typography>
      <Stack direction="row" spacing={1.5} sx={{ mt: 1 }}>
        <StatTile label="Regularizations" value={home?.myRegularizationsThisMonth ?? 0} />
        <StatTile label="Leaves" value={home?.myLeavesThisMonth ?? 0} />
        <StatTile label="Work from home" value={home?.myWfhThisMonth ?? 0} />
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
          <AttendanceSummary home={home} />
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
