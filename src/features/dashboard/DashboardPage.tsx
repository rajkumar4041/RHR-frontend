import { useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import CampaignIcon from '@mui/icons-material/CampaignOutlined';
import EventNoteIcon from '@mui/icons-material/EventNoteOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTimeOutlined';
import EditCalendarIcon from '@mui/icons-material/EditCalendarOutlined';
import HomeWorkIcon from '@mui/icons-material/HomeWorkOutlined';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { DashboardCalendar } from '@/features/calendar/DashboardCalendar';
import { RegularizeDialog } from '@/features/attendance/RegularizeDialog';
import { WfhDialog } from '@/features/attendance/WfhDialog';
import { useHome, type ApplyCount, type HomeData } from './dashboardApi';
import { WelcomeHero } from './widgets/WelcomeHero';
import { PunchCard } from './widgets/PunchCard';
import { PeopleWidget } from './widgets/PeopleWidget';
import { NewJoinersWidget } from './widgets/NewJoinersWidget';
import { LeaveBalanceWidget } from './widgets/LeaveBalanceWidget';
import { QuickLinksWidget } from './widgets/QuickLinksWidget';
import { AdminStats } from './widgets/AdminStats';
import { WidgetCard } from './widgets/WidgetCard';

const EMPTY: ApplyCount = { total: 0, pending: 0, approved: 0 };

function StatTile({ label, count }: { label: string; count: ApplyCount }) {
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
        {count.total}
      </Typography>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {count.pending} pending · {count.approved} approved
      </Typography>
    </Box>
  );
}

/** This month's applications by the current employee, plus quick actions. */
function AttendanceSummary({ home, employeeId }: { home?: HomeData; employeeId?: string | null }) {
  const navigate = useNavigate();
  const [regularizeOpen, setRegularizeOpen] = useState(false);
  const [wfhOpen, setWfhOpen] = useState(false);
  return (
    <WidgetCard title="Attendance & leave" dense>
      <Typography variant="caption" color="text.secondary">
        Applied this month
      </Typography>
      <Stack direction="row" spacing={1.5} sx={{ mt: 1 }}>
        <StatTile label="Regularizations" count={home?.myRegularizationsThisMonth ?? EMPTY} />
        <StatTile label="Leaves" count={home?.myLeavesThisMonth ?? EMPTY} />
        <StatTile label="Work from home" count={home?.myWfhThisMonth ?? EMPTY} />
      </Stack>

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
        <Button size="small" variant="outlined" startIcon={<EventNoteIcon />} onClick={() => navigate('/leave')}>
          Apply leave
        </Button>
        <Button size="small" variant="outlined" startIcon={<EditCalendarIcon />} onClick={() => setRegularizeOpen(true)}>
          Regularize
        </Button>
        <Button size="small" variant="outlined" startIcon={<HomeWorkIcon />} onClick={() => setWfhOpen(true)}>
          Work from home
        </Button>
        <Button size="small" variant="outlined" startIcon={<AccessTimeIcon />} onClick={() => navigate('/attendance')}>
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
          <AttendanceSummary home={home} employeeId={home?.employeeId} />
        </Stack>

        <Stack spacing={2.5}>
          <LeaveBalanceWidget home={home} />
          <NewJoinersWidget />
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
