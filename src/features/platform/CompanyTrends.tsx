import { Box, CircularProgress, Paper, Stack, Tooltip, Typography } from '@mui/material';
import { useCompanyTrends } from './platformApi';

const DONUT = [
  { key: 'active', label: 'Active', color: '#16a34a' },
  { key: 'trial', label: 'Trial', color: '#d97706' },
  { key: 'suspended', label: 'Suspended', color: '#e11d48' },
  { key: 'cancelled', label: 'Cancelled', color: '#94a3b8' },
] as const;

function Donut({ data }: { data: { label: string; value: number; color: string }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = 52;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <Stack direction="row" spacing={2.5} alignItems="center">
      <Box sx={{ position: 'relative', width: 128, height: 128 }}>
        <svg width={128} height={128} viewBox="0 0 128 128">
          <circle cx={64} cy={64} r={r} fill="none" stroke="#eef2f7" strokeWidth={16} />
          {data.map((d) => {
            const dash = (d.value / total) * c;
            const seg = (
              <circle
                key={d.label}
                cx={64}
                cy={64}
                r={r}
                fill="none"
                stroke={d.color}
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
              companies
            </Typography>
          </Box>
        </Box>
      </Box>
      <Stack spacing={0.75}>
        {data.map((d) => (
          <Stack key={d.label} direction="row" spacing={1} alignItems="center">
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: d.color }} />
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

export function CompanyTrends() {
  const { data, isLoading } = useCompanyTrends();
  if (isLoading || !data) {
    return <CircularProgress size={24} />;
  }
  const maxOnboard = Math.max(1, ...data.onboardedByMonth.map((m) => m.count));
  const donutData = DONUT.map((d) => ({ label: d.label, value: data[d.key], color: d.color }));

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr' }, gap: 2.5, alignItems: 'start' }}>
      {/* Onboarded by month */}
      <Paper elevation={0} sx={{ p: 2.5, border: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="baseline" mb={2}>
          <Typography variant="subtitle1" fontWeight={700}>
            Companies onboarded
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {data.onboardedThisMonth} this month · {data.deboarded} deboarded
          </Typography>
        </Stack>
        <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1.5, height: 160, pt: 1 }}>
          {data.onboardedByMonth.map((m) => {
            const h = m.count > 0 ? Math.max(8, (m.count / maxOnboard) * 130) : 2;
            return (
              <Tooltip key={m.label} title={`${m.count} onboarded`} arrow>
                <Stack alignItems="center" spacing={0.75} sx={{ flex: 1 }}>
                  <Typography variant="caption" fontWeight={700} sx={{ fontSize: 11 }}>
                    {m.count > 0 ? m.count : ''}
                  </Typography>
                  <Box
                    sx={{
                      width: '100%',
                      maxWidth: 36,
                      height: h,
                      borderRadius: 1,
                      bgcolor: m.count > 0 ? 'primary.main' : 'action.hover',
                    }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {m.label}
                  </Typography>
                </Stack>
              </Tooltip>
            );
          })}
        </Box>
      </Paper>

      {/* Status breakdown */}
      <Paper elevation={0} sx={{ p: 2.5, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="subtitle1" fontWeight={700} mb={2}>
          Company status
        </Typography>
        <Donut data={donutData} />
      </Paper>
    </Box>
  );
}
