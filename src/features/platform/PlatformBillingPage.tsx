import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/NotificationsActiveOutlined';
import {
  useRevenue,
  useSetTenantBilling,
  useSendPaymentReminder,
  type CompanyBilling,
  type Period,
  type PaymentStatus,
} from './platformApi';
import { PeriodFilter, currentMonthPeriod } from './PeriodFilter';
import { PlanRequestsCard } from './PlanRequestsCard';
import { errorMessage } from '@/lib/axios';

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
  const setBilling = useSetTenantBilling();
  const remind = useSendPaymentReminder();

  const [billTarget, setBillTarget] = useState<CompanyBilling | null>(null);
  const [amount, setAmount] = useState('');
  const [limit, setLimit] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const openBill = (c: CompanyBilling) => {
    setBillTarget(c);
    setAmount(c.monthlyAmount != null ? String(c.monthlyAmount) : '');
    setLimit(c.employeeLimit != null ? String(c.employeeLimit) : '');
    setDueDate('');
    setError(null);
  };

  const saveBill = async () => {
    if (!billTarget) return;
    setError(null);
    const amt = Number(amount);
    if (!amt || amt < 0) {
      setError('Enter a monthly amount.');
      return;
    }
    try {
      await setBilling.mutateAsync({
        id: billTarget.tenantId,
        amount: amt,
        employeeLimit: limit.trim() === '' ? null : Number(limit),
        dueDate: dueDate || undefined,
      });
      setBillTarget(null);
      setNotice(`Monthly bill set for ${billTarget.company}.`);
    } catch (err) {
      setError(errorMessage(err, 'Could not set the bill'));
    }
  };

  const sendReminder = async (c: CompanyBilling) => {
    setNotice(null);
    try {
      await remind.mutateAsync(c.tenantId);
      setNotice(`Reminder sent to ${c.company}.`);
    } catch (err) {
      setNotice(errorMessage(err, 'Could not send reminder'));
    }
  };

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

      <PlanRequestsCard />

      <PeriodFilter value={period} onChange={setPeriod} />

      {notice && (
        <Chip color="info" variant="outlined" label={notice} onDelete={() => setNotice(null)} sx={{ alignSelf: 'flex-start' }} />
      )}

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
                      <TableCell align="right">Monthly</TableCell>
                      <TableCell align="right">Emp. limit</TableCell>
                      <TableCell align="right">Billed</TableCell>
                      <TableCell align="right">Paid</TableCell>
                      <TableCell align="right">Outstanding</TableCell>
                      <TableCell align="right">Actions</TableCell>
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
                        <TableCell align="right">{c.monthlyAmount != null ? inr(c.monthlyAmount) : '—'}</TableCell>
                        <TableCell align="right">{c.employeeLimit != null ? c.employeeLimit : 'Unlimited'}</TableCell>
                        <TableCell align="right">{c.billed > 0 ? inr(c.billed) : '—'}</TableCell>
                        <TableCell align="right">{c.paid > 0 ? inr(c.paid) : '—'}</TableCell>
                        <TableCell align="right">{c.outstanding > 0 ? inr(c.outstanding) : '—'}</TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            <Button size="small" onClick={() => openBill(c)}>
                              Set bill
                            </Button>
                            {c.outstanding > 0 && (
                              <Button
                                size="small"
                                color="warning"
                                startIcon={<NotificationsIcon fontSize="small" />}
                                disabled={remind.isPending}
                                onClick={() => sendReminder(c)}
                              >
                                Remind
                              </Button>
                            )}
                          </Stack>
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

      <Dialog open={Boolean(billTarget)} onClose={() => setBillTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Set monthly bill — {billTarget?.company}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {error && <Chip color="error" variant="outlined" label={error} sx={{ alignSelf: 'flex-start' }} />}
            <Typography variant="body2" color="text.secondary">
              Sets this company's monthly charge and raises an invoice for the current month that they
              must pay.
            </Typography>
            <TextField
              type="number"
              label="Monthly amount (₹)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              inputProps={{ min: 0, step: 1 }}
              fullWidth
              autoFocus
            />
            <TextField
              type="number"
              label="Employee limit"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              inputProps={{ min: 1, step: 1 }}
              fullWidth
              helperText="Leave blank for unlimited. They can't add more than this many employees."
            />
            <TextField
              type="date"
              label="Due date (optional)"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              helperText="Defaults to end of this month"
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setBillTarget(null)} color="inherit">
            Cancel
          </Button>
          <Button variant="contained" disabled={!amount || setBilling.isPending} onClick={saveBill}>
            {setBilling.isPending ? 'Saving…' : 'Set bill & invoice'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
