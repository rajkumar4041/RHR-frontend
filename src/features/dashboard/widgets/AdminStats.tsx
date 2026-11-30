import { Box, Stack, Typography } from '@mui/material';
import { useAdminStats, type StatCount } from '../dashboardApi';
import { useHasAnyRole } from '@/features/auth/useRoles';
import { WidgetCard } from './WidgetCard';

const DONUT_COLORS = ['#16a34a', '#a855f7', '#cbd5e1'];
const BAR_COLORS = ['#4f46e5', '#0ea5e9', '#16a34a', '#d97706', '#db2777', '#7c3aed'];

function Metric({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2.5,
        border: '1px solid',
        borderColor: 'divider',
        borderLeft: '3px solid',
        borderLeftColor: color,
      }}
    >
      <Typography variant="h4" fontWeight={800} sx={{ lineHeight: 1 }}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

function Donut({ data }: { data: StatCount[] }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <Stack direction="row" spacing={2} alignItems="center">
      <Box sx={{ position: 'relative', width: 128, height: 128 }}>
        <svg width={128} height={128} viewBox="0 0 128 128">
          <circle cx={64} cy={64} r={r} fill="none" stroke="#eef2f7" strokeWidth={16} />
          {data.map((d, i) => {
            const frac = d.value / total;
            const dash = frac * c;
            const seg = (
              <circle
                key={d.label}
                cx={64}
                cy={64}
                r={r}
                fill="none"
                stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                strokeWidth={16}
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 64 64)"
              />
            );
            offset += dash;
            return seg;
          })}
        </svg>
        <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h6" fontWeight={800} sx={{ lineHeight: 1 }}>
              {total}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              today
            </Typography>
          </Box>
        </Box>
      </Box>
      <Stack spacing={0.75}>
        {data.map((d, i) => (
          <Stack key={d.label} direction="row" spacing={1} alignItems="center">
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: DONUT_COLORS[i % DONUT_COLORS.length] }} />
            <Typography variant="body2" color="text.secondary">
              {d.label}
            </Typography>
            <Typography variant="body2" fontWeight={700}>
              {d.value}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}

function Bars({ data }: { data: StatCount[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <Stack spacing={1.25}>
      {data.map((d, i) => (
        <Box key={d.label}>
          <Stack direction="row" justifyContent="space-between" mb={0.25}>
            <Typography variant="body2">{d.label}</Typography>
            <Typography variant="body2" fontWeight={700}>
              {d.value}
            </Typography>
          </Stack>
          <Box sx={{ height: 8, borderRadius: 4, bgcolor: 'action.hover', overflow: 'hidden' }}>
            <Box
              sx={{
                width: `${(d.value / max) * 100}%`,
                height: '100%',
                borderRadius: 4,
                bgcolor: BAR_COLORS[i % BAR_COLORS.length],
              }}
            />
          </Box>
        </Box>
      ))}
    </Stack>
  );
}

export function AdminStats() {
  const isAdmin = useHasAnyRole()('COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'DEPARTMENT_MANAGER');
  const { data } = useAdminStats(isAdmin);

  if (!isAdmin || !data) return null;

  return (
    <Stack spacing={2.5}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(5, 1fr)' },
          gap: 2,
        }}
      >
        <Metric label="Total employees" value={data.totalEmployees} color="#4f46e5" />
        <Metric label="Present today" value={data.presentToday} color="#16a34a" />
        <Metric label="On leave today" value={data.onLeaveToday} color="#a855f7" />
        <Metric label="Joined today" value={data.joinedToday} color="#0ea5e9" />
        <Metric label="Pending approvals" value={data.pendingLeaveApprovals} color="#d97706" />
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5 }}>
        <WidgetCard title="Attendance today">
          <Donut data={data.attendanceToday} />
        </WidgetCard>
        <WidgetCard title="Headcount by department">
          {data.byDepartment.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No departments yet.
            </Typography>
          ) : (
            <Bars data={data.byDepartment} />
          )}
        </WidgetCard>
      </Box>
    </Stack>
  );
}
