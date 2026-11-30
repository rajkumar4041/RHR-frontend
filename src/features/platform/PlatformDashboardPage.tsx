import { Box, Card, CardContent, CircularProgress, Stack, Typography } from '@mui/material';
import { usePlatformMetrics } from './platformApi';
import { PlatformRevenueSupport } from './PlatformRevenueSupport';
import { CompanyTrends } from './CompanyTrends';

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
  const { data: metrics, isLoading } = usePlatformMetrics();
  const money = (n: number) => `₹${n.toLocaleString('en-IN')}`;

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Platform console</Typography>
        <Typography color="text.secondary">Cross-tenant administration & revenue</Typography>
      </Box>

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
          <Stat label="Companies" value={metrics.totalCompanies} />
          <Stat label="Active" value={metrics.activeCompanies} />
          <Stat label="Trial" value={metrics.trialCompanies} />
          <Stat label="Suspended" value={metrics.suspendedCompanies} />
          <Stat label="Employees" value={metrics.totalEmployees} />
          <Stat label="Users" value={metrics.totalUsers} />
          <Stat label="MRR" value={money(metrics.mrr)} />
          <Stat label="ARR" value={money(metrics.arr)} />
        </Box>
      )}

      <CompanyTrends />

      <PlatformRevenueSupport />
    </Stack>
  );
}
