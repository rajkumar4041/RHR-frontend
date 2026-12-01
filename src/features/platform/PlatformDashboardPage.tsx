import { useState } from 'react';
import { Box, Card, CardContent, CircularProgress, Divider, Paper, Stack, Typography } from '@mui/material';
import { usePlatformMetrics, type Period } from './platformApi';
import { PlatformRevenueSupport } from './PlatformRevenueSupport';
import { CompanyTrends } from './CompanyTrends';
import { PeriodFilter, currentMonthPeriod } from './PeriodFilter';

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
      <CardContent>
        <Typography variant="overline" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h4" sx={{ mt: 0.5 }}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  );
}

export function PlatformDashboardPage() {
  const [period, setPeriod] = useState<Period>(currentMonthPeriod);
  const { data: metrics, isLoading } = usePlatformMetrics(period);
  const money = (n: number) => `₹${n.toLocaleString('en-IN')}`;

  const scoped = Boolean(period.from || period.to);
  // Counts below reflect companies/people registered in the chosen period.
  const countHint = scoped ? ' in period' : '';

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Platform console</Typography>
        <Typography color="text.secondary">Cross-tenant administration &amp; revenue</Typography>
      </Box>

      <Paper
        elevation={0}
        sx={{ p: 2, border: '1px solid', borderColor: 'divider', bgcolor: 'background.default' }}
      >
        <PeriodFilter value={period} onChange={setPeriod} />
      </Paper>

      {isLoading || !metrics ? (
        <CircularProgress />
      ) : (
        <Box
          sx={{
            display: 'grid',
            gap: 2.5,
            gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
          }}
        >
          <Stat label={`Companies${countHint}`} value={metrics.totalCompanies} />
          <Stat label="Active" value={metrics.activeCompanies} />
          <Stat label="Trial" value={metrics.trialCompanies} />
          <Stat label="Suspended" value={metrics.suspendedCompanies} />
          <Stat label={`Employees${countHint}`} value={metrics.totalEmployees} />
          <Stat label={`Users${countHint}`} value={metrics.totalUsers} />
          <Stat label="MRR" value={money(metrics.mrr)} />
          <Stat label="ARR" value={money(metrics.arr)} />
        </Box>
      )}

      <CompanyTrends />

      <Divider />

      <Typography variant="h6" fontWeight={700}>
        Revenue &amp; billing
      </Typography>
      <PlatformRevenueSupport period={period} />
    </Stack>
  );
}
