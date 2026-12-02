import { useState } from 'react';
import {
  Box,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/DownloadOutlined';
import { SearchSelect } from '@/components/SearchSelect';
import { usePayrollSelf, useDownloadPayslip } from './payrollApi';
import type { PayslipStatus } from '@/types/payroll';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

const STATUS_COLOR: Record<PayslipStatus, 'default' | 'warning' | 'success'> = {
  DRAFT: 'default',
  APPROVED: 'warning',
  PAID: 'success',
};

function Metric({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <Paper
      elevation={0}
      sx={{ p: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider', borderTop: `3px solid ${accent}` }}
    >
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5 }}>
        {value}
      </Typography>
    </Paper>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <Stack direction="row" justifyContent="space-between">
      <Typography variant="body2" color={strong ? 'text.primary' : 'text.secondary'} fontWeight={strong ? 700 : 400}>
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={strong ? 800 : 600}>
        {value}
      </Typography>
    </Stack>
  );
}

export function MyPayroll() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const { data, isLoading } = usePayrollSelf(year);
  const download = useDownloadPayslip();

  if (isLoading || !data) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  const bd = data.currentStructure;
  const maxNet = Math.max(1, ...data.monthlySeries.map((m) => m.net));
  const years = [now.getFullYear(), now.getFullYear() - 1, now.getFullYear() - 2];

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h4">My salary</Typography>
        <Typography color="text.secondary">Your pay, breakdown and payslip history</Typography>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2 }}>
        <Metric label="This month (net)" value={inr(data.thisMonthNet)} accent="#16a34a" />
        <Metric label="Last month (net)" value={inr(data.lastMonthNet)} accent="#4f46e5" />
        <Metric label={`Year to date (${data.year})`} value={inr(data.yearToDateNet)} accent="#0ea5e9" />
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr' }, gap: 2.5, alignItems: 'start' }}>
        {/* Monthly net graph */}
        <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="subtitle1" fontWeight={700}>
              Net pay by month
            </Typography>
            <SearchSelect
              size="small"
              disableClearable
              value={String(year)}
              onChange={(e) => setYear(Number(e.target.value))}
              options={years.map((y) => ({ value: String(y), label: String(y) }))}
            />
          </Stack>
          <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 180, pt: 1 }}>
            {data.monthlySeries.map((m) => {
              const h = m.net > 0 ? Math.max(6, (m.net / maxNet) * 150) : 2;
              const isCurrent = year === now.getFullYear() && m.month === now.getMonth() + 1;
              return (
                <Tooltip key={m.month} title={m.net > 0 ? inr(m.net) : 'No pay'} arrow>
                  <Stack alignItems="center" spacing={0.5} sx={{ flex: 1 }}>
                    <Box
                      sx={{
                        width: '100%',
                        maxWidth: 24,
                        height: h,
                        borderRadius: 1,
                        bgcolor: m.net > 0 ? (isCurrent ? 'primary.main' : '#a5b4fc') : 'action.hover',
                        transition: 'height 200ms',
                      }}
                    />
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>
                      {MONTHS[m.month - 1]}
                    </Typography>
                  </Stack>
                </Tooltip>
              );
            })}
          </Box>
        </Paper>

        {/* Current salary breakdown */}
        <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            Current salary
          </Typography>
          {!bd ? (
            <Typography variant="body2" color="text.secondary">
              No salary structure assigned yet.
            </Typography>
          ) : (
            <Stack spacing={1}>
              <Row label="Basic" value={inr(bd.basic)} />
              <Row label="HRA" value={inr(bd.hra)} />
              <Row label="Allowances" value={inr(bd.allowances)} />
              {bd.variable > 0 && <Row label="Variable" value={inr(bd.variable)} />}
              <Divider sx={{ my: 0.5 }} />
              <Row label="Gross" value={inr(bd.gross)} strong />
              <Row label="Deductions" value={`- ${inr(bd.deductions)}`} />
              <Divider sx={{ my: 0.5 }} />
              <Row label="Net (take home)" value={inr(bd.net)} strong />
              {bd.effectiveFrom && (
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                  Effective from {bd.effectiveFrom}
                </Typography>
              )}
            </Stack>
          )}
        </Paper>
      </Box>

      {/* Payslip history */}
      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="subtitle1" fontWeight={700} sx={{ p: 2.5, pb: 1.5 }}>
          Payslips
        </Typography>
        {data.payslips.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ px: 2.5, pb: 2.5 }}>
            No payslips yet.
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Period</TableCell>
                <TableCell align="right">Gross</TableCell>
                <TableCell align="right">Deductions</TableCell>
                <TableCell align="right">Net</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Payslip</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.payslips.map((p) => (
                <TableRow key={p.id} hover>
                  <TableCell>
                    {MONTHS[p.month - 1]} {p.year}
                  </TableCell>
                  <TableCell align="right">{inr(p.gross)}</TableCell>
                  <TableCell align="right">{inr(p.totalDeductions)}</TableCell>
                  <TableCell align="right">{inr(p.net)}</TableCell>
                  <TableCell>
                    <Chip size="small" variant="outlined" label={p.status} color={STATUS_COLOR[p.status]} />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Download payslip (PDF)" arrow>
                      <IconButton
                        size="small"
                        disabled={download.isPending}
                        onClick={() => download.mutate({ id: p.id, month: p.month, year: p.year })}
                      >
                        <DownloadIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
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
