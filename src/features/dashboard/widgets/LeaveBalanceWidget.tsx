import { Box, Stack, Typography } from '@mui/material';
import { WidgetCard } from './WidgetCard';
import type { HomeData } from '../dashboardApi';

export function LeaveBalanceWidget({ home }: { home?: HomeData }) {
  const balances = home?.leaveBalances ?? [];

  return (
    <WidgetCard title="My leave balance">
      {balances.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No leave balances yet.
        </Typography>
      ) : (
        <Stack spacing={1.5}>
          {balances.map((b) => {
            const remaining = Math.max(0, b.remaining);
            const pct = b.entitled > 0 ? Math.min(100, (b.used / b.entitled) * 100) : 0;
            return (
              <Box key={b.leaveType}>
                <Stack direction="row" justifyContent="space-between" mb={0.5}>
                  <Typography variant="body2" fontWeight={600}>
                    {b.leaveType}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {remaining} left
                  </Typography>
                </Stack>
                <Box sx={{ height: 6, borderRadius: 3, bgcolor: 'action.hover', overflow: 'hidden' }}>
                  <Box sx={{ width: `${pct}%`, height: '100%', bgcolor: 'primary.main' }} />
                </Box>
              </Box>
            );
          })}
        </Stack>
      )}
    </WidgetCard>
  );
}
