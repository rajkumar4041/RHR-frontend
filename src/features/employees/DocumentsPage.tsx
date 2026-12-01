import { useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/DownloadOutlined';
import UploadIcon from '@mui/icons-material/UploadFileOutlined';
import {
  useAllDocuments,
  useMyDocuments,
  useDownloadDocument,
  useAdminUploadDocument,
  useEmployees,
} from './employeeApi';
import { useHasAnyRole } from '@/features/auth/useRoles';
import { errorMessage } from '@/lib/axios';

const CATEGORY_LABELS: Record<string, string> = {
  AADHAAR: 'Aadhaar',
  PAN: 'PAN',
  OFFER_LETTER: 'Offer letter',
  INCREMENT_LETTER: 'Increment letter',
  EXPERIENCE_LETTER: 'Experience letter',
  CONTRACT: 'Contract',
  OTHER: 'Other',
};
const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label }));
const labelFor = (v: string) => CATEGORY_LABELS[v] ?? v;
const sizeKb = (n: number | null) => (n == null ? '' : `${Math.max(1, Math.round(n / 1024))} KB`);
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString();

/**
 * Company documents. Admin/HR see every employee's documents and can filter by
 * employee; everyone else sees only their own.
 */
export function DocumentsPage() {
  const hasAnyRole = useHasAnyRole();
  const canViewAll = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE');

  const [employeeId, setEmployeeId] = useState('');
  const download = useDownloadDocument();

  // Upload-for-an-employee controls (admin/HR only).
  const upload = useAdminUploadDocument();
  const [upEmployeeId, setUpEmployeeId] = useState('');
  const [upCategory, setUpCategory] = useState('AADHAAR');
  const [upError, setUpError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const pickAndUpload = (file?: File) => {
    if (!file) return;
    if (!upEmployeeId) {
      setUpError('Select an employee first.');
      return;
    }
    setUpError(null);
    upload.mutate(
      { employeeId: upEmployeeId, category: upCategory, file },
      { onError: (e) => setUpError(errorMessage(e, 'Could not upload document')) },
    );
  };

  const employees = useEmployees({ page: 0, size: 200, enabled: canViewAll });
  const all = useAllDocuments(employeeId || undefined, canViewAll);
  const mine = useMyDocuments(!canViewAll);

  const employeeOptions = useMemo(
    () =>
      (employees.data?.content ?? []).map((e) => ({
        id: e.id,
        label: `${e.firstName ?? ''} ${e.lastName ?? ''}`.trim() || e.employeeCode || e.email,
      })),
    [employees.data],
  );

  const isLoading = canViewAll ? all.isLoading : mine.isLoading;

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        sx={{ mb: 2 }}
      >
        <Box>
          <Typography variant="h5" fontWeight={800}>
            Documents
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {canViewAll
              ? 'Every employee document — Aadhaar, offer letters, increment letters and more.'
              : 'Your documents shared by HR.'}
          </Typography>
        </Box>
        {canViewAll && (
          <TextField
            select
            size="small"
            label="Filter by employee"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            sx={{ minWidth: 260 }}
          >
            <MenuItem value="">All employees</MenuItem>
            {employeeOptions.map((o) => (
              <MenuItem key={o.id} value={o.id}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Stack>

      {canViewAll && (
        <Paper
          elevation={0}
          sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, p: 2, mb: 2 }}
        >
          <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5 }}>
            Add a document for an employee
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
            <TextField
              select
              size="small"
              label="Employee"
              value={upEmployeeId}
              onChange={(e) => setUpEmployeeId(e.target.value)}
              sx={{ minWidth: 240 }}
            >
              <MenuItem value="">Select an employee</MenuItem>
              {employeeOptions.map((o) => (
                <MenuItem key={o.id} value={o.id}>
                  {o.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Type"
              value={upCategory}
              onChange={(e) => setUpCategory(e.target.value)}
              sx={{ minWidth: 180 }}
            >
              {CATEGORY_OPTIONS.map((c) => (
                <MenuItem key={c.value} value={c.value}>
                  {c.label}
                </MenuItem>
              ))}
            </TextField>
            <input
              ref={fileRef}
              type="file"
              hidden
              onChange={(e) => {
                pickAndUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <Button
              variant="contained"
              startIcon={<UploadIcon />}
              disabled={upload.isPending}
              onClick={() => fileRef.current?.click()}
            >
              {upload.isPending ? 'Uploading…' : 'Upload'}
            </Button>
          </Stack>
          {upError && (
            <Alert severity="error" sx={{ mt: 1.5 }}>
              {upError}
            </Alert>
          )}
        </Paper>
      )}

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : canViewAll ? (
          (all.data ?? []).length === 0 ? (
            <Empty />
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Employee</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Size</TableCell>
                  <TableCell>Uploaded</TableCell>
                  <TableCell align="right">Download</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(all.data ?? []).map((d) => (
                  <TableRow key={d.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {d.employeeName}
                      </Typography>
                      {d.employeeCode && (
                        <Typography variant="caption" color="text.secondary">
                          {d.employeeCode}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" variant="outlined" label={labelFor(d.category)} />
                    </TableCell>
                    <TableCell>{d.name}</TableCell>
                    <TableCell>{sizeKb(d.fileSize)}</TableCell>
                    <TableCell>{fmtDate(d.createdAt)}</TableCell>
                    <TableCell align="right">
                      <Tooltip title="Download" arrow>
                        <IconButton
                          size="small"
                          onClick={() => download.mutate({ id: d.id, name: d.name })}
                        >
                          <DownloadIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        ) : (mine.data ?? []).length === 0 ? (
          <Empty />
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Type</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Size</TableCell>
                <TableCell>Uploaded</TableCell>
                <TableCell align="right">Download</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(mine.data ?? []).map((d) => (
                <TableRow key={d.id} hover>
                  <TableCell>
                    <Chip size="small" variant="outlined" label={labelFor(d.category)} />
                  </TableCell>
                  <TableCell>{d.name}</TableCell>
                  <TableCell>{sizeKb(d.fileSize)}</TableCell>
                  <TableCell>{fmtDate(d.createdAt)}</TableCell>
                  <TableCell align="right">
                    <Tooltip title="Download" arrow>
                      <IconButton
                        size="small"
                        onClick={() => download.mutate({ id: d.id, name: d.name })}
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
    </Box>
  );
}

function Empty() {
  return (
    <Box sx={{ p: 4, textAlign: 'center' }}>
      <Typography color="text.secondary">No documents yet.</Typography>
    </Box>
  );
}
