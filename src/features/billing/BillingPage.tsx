import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from '@mui/material';
import { humanize } from '@/lib/humanize';
import { SearchSelect } from '@/components/SearchSelect';
import AddIcon from '@mui/icons-material/Add';
import { useCancelSubscription, useInvoices, useSubscription } from './billingApi';
import { ChangePlanDialog } from './ChangePlanDialog';
import { GenerateInvoiceDialog } from './GenerateInvoiceDialog';
import { InvoiceDetailDialog } from './InvoiceDetailDialog';
import { INVOICE_STATUSES, type InvoiceStatus } from '@/types/billing';
import { useHasAnyRole } from '@/features/auth/useRoles';

const STATUS_COLOR: Record<InvoiceStatus, 'default' | 'warning' | 'success' | 'error'> = {
  DRAFT: 'default',
  ISSUED: 'warning',
  PAID: 'success',
  OVERDUE: 'error',
  VOID: 'default',
};

const pad = (n: number) => String(n).padStart(2, '0');

/** Live trial countdown — days plus a ticking HH:MM:SS until the trial ends. */
function TrialCountdown({ endsAt }: { endsAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const end = new Date(endsAt).getTime();
  const ms = Math.max(0, end - now);
  const ended = end <= now;
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  const mins = Math.floor((ms % 3_600_000) / 60_000);
  const secs = Math.floor((ms % 60_000) / 1_000);
  // Progress across a nominal 14-day trial window.
  const pct = Math.min(100, Math.max(0, (ms / (14 * 86_400_000)) * 100));

  return (
    <Paper
      elevation={0}
      sx={{
        border: '1px solid',
        borderColor: ended ? 'error.main' : 'primary.main',
        bgcolor: 'action.hover',
        borderRadius: 3,
        p: 3,
      }}
    >
      <Typography variant="overline" color="text.secondary">
        Free trial
      </Typography>
      {ended ? (
        <Typography variant="h5" color="error.main" fontWeight={800}>
          Your trial has ended
        </Typography>
      ) : (
        <>
          <Stack direction="row" spacing={1} alignItems="baseline" sx={{ mt: 0.5 }}>
            <Typography variant="h4" fontWeight={800} color="primary.main">
              {days}
            </Typography>
            <Typography variant="h6" color="text.secondary">
              {days === 1 ? 'day' : 'days'} left
            </Typography>
            <Typography variant="h6" sx={{ ml: 1, fontVariantNumeric: 'tabular-nums' }}>
              {days}d {pad(hours)}:{pad(mins)}:{pad(secs)}
            </Typography>
          </Stack>
          <LinearProgress variant="determinate" value={pct} sx={{ mt: 1.5, height: 8, borderRadius: 4 }} />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Trial ends on {new Date(endsAt).toLocaleString()}
          </Typography>
        </>
      )}
    </Paper>
  );
}

export function BillingPage() {
  const canManage = useHasAnyRole()('COMPANY_ADMIN', 'FINANCE_MANAGER');
  const { data: sub, isLoading: subLoading } = useSubscription();
  const cancel = useCancelSubscription();

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [status, setStatus] = useState('');
  const [changeOpen, setChangeOpen] = useState(false);
  const [genOpen, setGenOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useInvoices(page, size, status || undefined);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Billing</Typography>
        <Typography color="text.secondary">Subscription and invoices</Typography>
      </Box>

      {(() => {
        // Show the trial countdown whenever the trial end is still in the future.
        const end = sub?.trialEndsAt;
        return end && new Date(end).getTime() > Date.now() ? <TrialCountdown endsAt={end} /> : null;
      })()}

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3 }}>
        {subLoading ? (
          <CircularProgress size={24} />
        ) : sub ? (
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2}>
            <Box>
              <Typography variant="overline" color="text.secondary">
                Current plan
              </Typography>
              <Typography variant="h5">{sub.planName}</Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1 }} alignItems="center">
                <Chip size="small" label={sub.status} color="primary" variant="outlined" />
                <Chip size="small" label={sub.billingCycle} variant="outlined" />
                {sub.cancelAtPeriodEnd && (
                  <Chip size="small" label="Cancels at period end" color="warning" variant="outlined" />
                )}
              </Stack>
              {sub.currentPeriodEnd && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Renews / ends: {new Date(sub.currentPeriodEnd).toLocaleDateString()}
                </Typography>
              )}
            </Box>
            {canManage && (
              <Stack direction="row" spacing={1.5} alignItems="flex-start">
                <Button variant="outlined" onClick={() => setChangeOpen(true)}>
                  Contact to change plan
                </Button>
                <Button
                  color="error"
                  disabled={sub.cancelAtPeriodEnd || cancel.isPending}
                  onClick={() => cancel.mutate()}
                >
                  Cancel
                </Button>
              </Stack>
            )}
          </Stack>
        ) : (
          <Typography color="text.secondary">No subscription found.</Typography>
        )}
      </Paper>

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" spacing={2} justifyContent="space-between" sx={{ p: 2 }}>
          <SearchSelect
            size="small"
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: 180 }}
            options={[
              { value: '', label: 'All statuses' },
              ...INVOICE_STATUSES.map((s) => ({ value: s, label: humanize(s) })),
            ]}
          />
          {canManage && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setGenOpen(true)}>
              Generate invoice
            </Button>
          )}
        </Stack>

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
            <CircularProgress />
          </Box>
        ) : isError ? (
          <Box sx={{ p: 3 }}>
            <Alert severity="error" action={<Button onClick={() => refetch()}>Retry</Button>}>
              Failed to load invoices.
            </Alert>
          </Box>
        ) : !data || data.content.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography variant="h6">No invoices yet</Typography>
            <Typography color="text.secondary">Generate your first invoice.</Typography>
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Invoice #</TableCell>
                    <TableCell>Period</TableCell>
                    <TableCell align="right">Total</TableCell>
                    <TableCell align="right">Paid</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.content.map((inv) => (
                    <TableRow key={inv.id} hover sx={{ cursor: 'pointer' }} onClick={() => setDetailId(inv.id)}>
                      <TableCell>{inv.invoiceNumber}</TableCell>
                      <TableCell>
                        {inv.periodStart} → {inv.periodEnd}
                      </TableCell>
                      <TableCell align="right">
                        {inv.currency} {inv.total}
                      </TableCell>
                      <TableCell align="right">{inv.amountPaid}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={inv.status}
                          color={STATUS_COLOR[inv.status]}
                          variant="outlined"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={data.totalElements}
              page={page}
              rowsPerPage={size}
              onPageChange={(_, p) => setPage(p)}
              onRowsPerPageChange={(e) => {
                setSize(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[10, 20, 50]}
            />
          </>
        )}
      </Paper>

      <ChangePlanDialog open={changeOpen} onClose={() => setChangeOpen(false)} />
      <GenerateInvoiceDialog open={genOpen} onClose={() => setGenOpen(false)} />
      <InvoiceDetailDialog invoiceId={detailId} canManage={canManage} onClose={() => setDetailId(null)} />
    </Stack>
  );
}
