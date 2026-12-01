import { useMemo, useState } from 'react';
import {
  Box,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useRevenue, type Period, type PaymentStatus } from './platformApi';
import { PeriodFilter, currentMonthPeriod } from './PeriodFilter';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

const PAYMENT: Record<PaymentStatus, { label: string; color: 'success' | 'error' | 'warning' | 'default' }> = {
  PAID: { label: 'Paid', color: 'success' },
  PARTIAL: { label: 'Partially paid', color: 'warning' },
  UNPAID: { label: 'Unpaid', color: 'error' },
  NO_INVOICE: { label: 'Not billed', color: 'default' },
};

const FILTERS: { key: 'ALL' | PaymentStatus; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PAID', label: 'Paid' },
  { key: 'UNPAID', label: 'Unpaid' },
  { key: 'PARTIAL', label: 'Partial' },
  { key: 'NO_INVOICE', label: 'Not billed' },
];

function Metric({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <Paper
      elevation={0}
      sx={{ p: 2.5, border: '1px solid', borderColor: 'divider', borderLeft: `3px solid ${color}` }}
    >
      <Typography variant="h5" fontWeight={800}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Paper>
  );
}

export function PlatformBillingPage() {
  const [period, setPeriod] = useState<Period>(currentMonthPeriod);
  const [filter, setFilter] = useState<'ALL' | PaymentStatus>('ALL');
  const { data: rev, isLoading } = useRevenue(period);

  const rows = useMemo(() => {
    const all = rev?.companies ?? [];
    return filter === 'ALL' ? all : all.filter((c) => c.paymentStatus === filter);
  }, [rev, filter]);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Billing</Typography>
        <Typography color="text.secondary">
          Who has paid their bill for the selected period, and who still owes
        </Typography>
      </Box>

      <PeriodFilter value={period} onChange={setPeriod} />

      {isLoading || !rev ? (
        <CircularProgress />
      ) : (
        <>
          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(5, 1fr)' },
            }}
          >
            <Metric label="Billed" value={inr(rev.billed)} color="#6366f1" />
            <Metric label="Collected" value={inr(rev.totalCollected)} color="#16a34a" />
            <Metric label="Outstanding" value={inr(rev.outstanding)} color="#d97706" />
            <Metric label="Companies paid" value={String(rev.paidCompanies)} color="#16a34a" />
            <Metric label="Companies owing" value={String(rev.unpaidCompanies)} color="#dc2626" />
          </Box>

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {FILTERS.map((f) => (
              <Chip
                key={f.key}
                label={f.label}
                size="small"
                color={filter === f.key ? 'primary' : 'default'}
                variant={filter === f.key ? 'filled' : 'outlined'}
                onClick={() => setFilter(f.key)}
              />
            ))}
          </Stack>

          <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
            {rows.length === 0 ? (
              <Box sx={{ p: 6, textAlign: 'center' }}>
                <Typography color="text.secondary">No companies for this period and filter.</Typography>
              </Box>
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Company</TableCell>
                      <TableCell>Plan</TableCell>
                      <TableCell>Payment</TableCell>
                      <TableCell align="right">Billed</TableCell>
                      <TableCell align="right">Paid</TableCell>
                      <TableCell align="right">Outstanding</TableCell>
                      <TableCell>Last paid</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((c) => (
                      <TableRow key={c.tenantId} hover>
                        <TableCell>
                          <Typography variant="body2">{c.company}</Typography>
                          {c.email && (
                            <Typography variant="caption" color="text.secondary">
                              {c.email}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>{c.planCode ?? '—'}</TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            variant="outlined"
                            label={PAYMENT[c.paymentStatus].label}
                            color={PAYMENT[c.paymentStatus].color}
                          />
                        </TableCell>
                        <TableCell align="right">{c.billed > 0 ? inr(c.billed) : '—'}</TableCell>
                        <TableCell align="right">{c.paid > 0 ? inr(c.paid) : '—'}</TableCell>
                        <TableCell align="right">{c.outstanding > 0 ? inr(c.outstanding) : '—'}</TableCell>
                        <TableCell>
                          {c.lastPaidAt ? new Date(c.lastPaidAt).toLocaleDateString('en-IN') : '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </>
      )}
    </Stack>
  );
}
