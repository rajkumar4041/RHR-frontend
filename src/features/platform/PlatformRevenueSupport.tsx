import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Link,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { usePlatformSupport, useRespondSupport, useRevenue } from './platformApi';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

const INVOICE_COLOR: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
  PAID: 'success',
  ISSUED: 'warning',
  OVERDUE: 'error',
  DRAFT: 'default',
  VOID: 'default',
  NONE: 'default',
};

function Metric({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <Paper elevation={0} sx={{ p: 2.5, border: '1px solid', borderColor: 'divider', borderLeft: `3px solid ${color}` }}>
      <Typography variant="h5" fontWeight={800}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Paper>
  );
}

export function PlatformRevenueSupport() {
  const { data: rev, isLoading } = useRevenue();
  const { data: support } = usePlatformSupport();
  const respond = useRespondSupport();

  return (
    <Stack spacing={2.5}>
      {/* Revenue */}
      <Box>
        <Typography variant="h6" fontWeight={700} mb={1.5}>
          Revenue
        </Typography>
        {isLoading || !rev ? (
          <CircularProgress size={24} />
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2 }}>
            <Metric label="Collected" value={inr(rev.totalCollected)} color="#16a34a" />
            <Metric label="Outstanding" value={inr(rev.outstanding)} color="#d97706" />
            <Metric label="MRR" value={inr(rev.mrr)} color="#4f46e5" />
            <Metric label="ARR" value={inr(rev.arr)} color="#0ea5e9" />
          </Box>
        )}
      </Box>

      {/* Per-company billing */}
      {rev && (
        <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ p: 2 }}>
            Company billing ({rev.paidCompanies} paid · {rev.unpaidCompanies} outstanding)
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Company</TableCell>
                <TableCell>Plan</TableCell>
                <TableCell>Subscription</TableCell>
                <TableCell>Latest invoice</TableCell>
                <TableCell align="right">Outstanding</TableCell>
                <TableCell>Last paid</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rev.companies.map((c) => (
                <TableRow key={c.tenantId} hover>
                  <TableCell>{c.company}</TableCell>
                  <TableCell>{c.planCode ?? '—'}</TableCell>
                  <TableCell>{c.subscriptionStatus}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      variant="outlined"
                      label={c.latestInvoiceStatus}
                      color={INVOICE_COLOR[c.latestInvoiceStatus] ?? 'default'}
                    />
                  </TableCell>
                  <TableCell align="right">{c.outstanding > 0 ? inr(c.outstanding) : '—'}</TableCell>
                  <TableCell>{c.lastPaidAt ? new Date(c.lastPaidAt).toLocaleDateString('en-IN') : '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}

      {/* Support queries */}
      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="subtitle1" fontWeight={700} sx={{ p: 2 }}>
          Support requests
        </Typography>
        {(support ?? []).length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ px: 2, pb: 2 }}>
            No support requests.
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Company</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Document</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(support ?? []).map((s) => (
                <TableRow key={s.id} hover>
                  <TableCell>{s.company}</TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {s.title}
                    </Typography>
                    {s.description && (
                      <Typography variant="caption" color="text.secondary">
                        {s.description}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {s.documentUrl ? (
                      <Link href={s.documentUrl} target="_blank" rel="noopener">
                        View
                      </Link>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip size="small" variant="outlined" label={s.status} />
                  </TableCell>
                  <TableCell align="right">
                    {s.status !== 'RESOLVED' && s.status !== 'CLOSED' && (
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Button
                          size="small"
                          disabled={respond.isPending}
                          onClick={() => respond.mutate({ id: s.id, status: 'IN_PROGRESS' })}
                        >
                          In progress
                        </Button>
                        <Button
                          size="small"
                          color="success"
                          disabled={respond.isPending}
                          onClick={() => respond.mutate({ id: s.id, status: 'RESOLVED' })}
                        >
                          Resolve
                        </Button>
                      </Stack>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>
    </Stack>
  );
}
