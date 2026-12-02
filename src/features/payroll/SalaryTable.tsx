import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/DownloadOutlined';
import { SearchSelect } from '@/components/SearchSelect';
import { useAllSalaries, type SalaryRow } from './payrollApi';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

const HEADERS = [
  'Employee Code', 'Name', 'Email', 'Basic', 'HRA', 'Allowances', 'Variable', 'Deductions', 'Gross', 'Net', 'Effective From',
];
const toCells = (r: SalaryRow): (string | number)[] => [
  r.employeeCode, r.name, r.email, r.basic, r.hra, r.allowances, r.variable, r.deductions, r.gross, r.net, r.effectiveFrom ?? '',
];

function saveBlob(content: BlobPart, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function toCsv(rows: SalaryRow[]): string {
  const esc = (v: string | number) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = rows.map((r) => toCells(r).map(esc).join(','));
  return [HEADERS.join(','), ...lines].join('\n');
}

function toXls(rows: SalaryRow[]): string {
  // Excel opens an HTML table saved as .xls.
  const esc = (v: string | number) =>
    String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const head = `<tr>${HEADERS.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>`;
  const body = rows.map((r) => `<tr>${toCells(r).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('');
  return `<html><head><meta charset="utf-8"></head><body><table border="1">${head}${body}</table></body></html>`;
}

/** All-employee salaries with a search filter + CSV download. */
export function SalaryTable() {
  const { data, isLoading } = useAllSalaries();
  const [q, setQ] = useState('');
  const [period, setPeriod] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');

  const rows = useMemo(() => {
    const mult = period === 'YEARLY' ? 12 : 1;
    const all = (data ?? []).map((r) => ({
      ...r,
      basic: r.basic * mult,
      hra: r.hra * mult,
      allowances: r.allowances * mult,
      variable: r.variable * mult,
      deductions: r.deductions * mult,
      gross: r.gross * mult,
      net: r.net * mult,
    }));
    const term = q.trim().toLowerCase();
    if (!term) return all;
    return all.filter(
      (r) =>
        r.name.toLowerCase().includes(term) ||
        r.employeeCode?.toLowerCase().includes(term) ||
        r.email?.toLowerCase().includes(term),
    );
  }, [data, q, period]);

  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const base = `employee-salaries-${period.toLowerCase()}-${new Date().toISOString().slice(0, 10)}`;

  const download = async (format: 'csv' | 'xls' | 'pdf') => {
    setMenuAnchor(null);
    if (format === 'csv') {
      saveBlob(toCsv(rows), 'text/csv;charset=utf-8', `${base}.csv`);
    } else if (format === 'xls') {
      saveBlob(toXls(rows), 'application/vnd.ms-excel', `${base}.xls`);
    } else {
      // Load the PDF library on demand to keep the main bundle small.
      const { jsPDF } = await import('jspdf');
      const { default: autoTable } = await import('jspdf-autotable');
      const doc = new jsPDF({ orientation: 'landscape' });
      doc.setFontSize(13);
      doc.text(`Employee salaries (${period.toLowerCase()})`, 14, 14);
      autoTable(doc, {
        head: [HEADERS],
        body: rows.map((r) => toCells(r).map(String)),
        startY: 20,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [79, 70, 229] },
      });
      doc.save(`${base}.pdf`);
    }
  };

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        sx={{ p: 2 }}
      >
        <Typography variant="subtitle1" fontWeight={700}>
          All employee salaries
        </Typography>
        <Stack direction="row" spacing={1.5}>
          <SearchSelect
            size="small"
            label="Period"
            disableClearable
            value={period}
            onChange={(e) => setPeriod(e.target.value as 'MONTHLY' | 'YEARLY')}
            sx={{ minWidth: 120 }}
            options={[
              { value: 'MONTHLY', label: 'Monthly' },
              { value: 'YEARLY', label: 'Yearly' },
            ]}
          />
          <TextField
            size="small"
            placeholder="Filter by name, code or email"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            sx={{ minWidth: 240 }}
          />
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            disabled={rows.length === 0}
            onClick={(e) => setMenuAnchor(e.currentTarget)}
          >
            Download
          </Button>
          <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
            <MenuItem onClick={() => download('csv')}>CSV (.csv)</MenuItem>
            <MenuItem onClick={() => download('xls')}>Excel (.xls)</MenuItem>
            <MenuItem onClick={() => download('pdf')}>PDF (.pdf)</MenuItem>
          </Menu>
        </Stack>
      </Stack>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress size={24} />
        </Box>
      ) : rows.length === 0 ? (
        <Box sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">No matching employees.</Typography>
        </Box>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Employee</TableCell>
              <TableCell align="right">Basic</TableCell>
              <TableCell align="right">HRA</TableCell>
              <TableCell align="right">Allowances</TableCell>
              <TableCell align="right">Variable</TableCell>
              <TableCell align="right">Deductions</TableCell>
              <TableCell align="right">Gross</TableCell>
              <TableCell align="right">Net</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.employeeId} hover>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {r.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {r.employeeCode}
                  </Typography>
                </TableCell>
                <TableCell align="right">{inr(r.basic)}</TableCell>
                <TableCell align="right">{inr(r.hra)}</TableCell>
                <TableCell align="right">{inr(r.allowances)}</TableCell>
                <TableCell align="right">{inr(r.variable)}</TableCell>
                <TableCell align="right">{inr(r.deductions)}</TableCell>
                <TableCell align="right">{inr(r.gross)}</TableCell>
                <TableCell align="right">
                  <Typography variant="body2" fontWeight={700}>
                    {inr(r.net)}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Paper>
  );
}
