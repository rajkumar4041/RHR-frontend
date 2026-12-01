import { useRef, useState } from 'react';
import {
  Box,
  Chip,
  CircularProgress,
  IconButton,
  MenuItem,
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
import UploadIcon from '@mui/icons-material/UploadFileOutlined';
import DownloadIcon from '@mui/icons-material/DownloadOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import {
  useEmployeeDocuments,
  useUploadEmployeeDocument,
  useDeleteEmployeeDocument,
  useDownloadEmployeeDocument,
} from './employeeApi';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { errorMessage } from '@/lib/axios';
import type { EmployeeDocument } from './employeeApi';

const CATEGORIES: { value: string; label: string }[] = [
  { value: 'AADHAAR', label: 'Aadhaar' },
  { value: 'PAN', label: 'PAN' },
  { value: 'OFFER_LETTER', label: 'Offer letter' },
  { value: 'INCREMENT_LETTER', label: 'Increment letter' },
  { value: 'EXPERIENCE_LETTER', label: 'Experience letter' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'OTHER', label: 'Other' },
];
const labelFor = (v: string) => CATEGORIES.find((c) => c.value === v)?.label ?? v;
const sizeKb = (n: number | null) => (n == null ? '' : `${Math.max(1, Math.round(n / 1024))} KB`);

export function EmployeeDocuments({ employeeId }: { employeeId: string }) {
  const { data, isLoading } = useEmployeeDocuments(employeeId);
  const upload = useUploadEmployeeDocument(employeeId);
  const del = useDeleteEmployeeDocument(employeeId);
  const download = useDownloadEmployeeDocument(employeeId);

  const [category, setCategory] = useState('AADHAAR');
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<EmployeeDocument | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = (file?: File) => {
    if (!file) return;
    setError(null);
    upload.mutate(
      { category, file },
      { onError: (e) => setError(errorMessage(e, 'Could not upload document')) },
    );
  };

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
        Documents
      </Typography>

      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
        <TextField
          select
          size="small"
          label="Type"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          sx={{ minWidth: 180 }}
        >
          {CATEGORIES.map((c) => (
            <MenuItem key={c.value} value={c.value}>
              {c.label}
            </MenuItem>
          ))}
        </TextField>
        <input ref={inputRef} type="file" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
        <IconButton color="primary" disabled={upload.isPending} onClick={() => inputRef.current?.click()}>
          <UploadIcon />
        </IconButton>
        <Typography variant="caption" color="text.secondary">
          {upload.isPending ? 'Uploading…' : 'Pick a type, then upload (Aadhaar, offer letter, etc.)'}
        </Typography>
      </Stack>

      {error && (
        <Typography variant="caption" color="error" sx={{ display: 'block', mb: 1 }}>
          {error}
        </Typography>
      )}

      {isLoading ? (
        <CircularProgress size={22} />
      ) : (data ?? []).length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No documents yet.
        </Typography>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Type</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Size</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(data ?? []).map((d) => (
              <TableRow key={d.id} hover>
                <TableCell>
                  <Chip size="small" variant="outlined" label={labelFor(d.category)} />
                </TableCell>
                <TableCell>{d.name}</TableCell>
                <TableCell>{sizeKb(d.fileSize)}</TableCell>
                <TableCell align="right">
                  <Tooltip title="Download" arrow>
                    <IconButton size="small" onClick={() => download.mutate({ id: d.id, name: d.name })}>
                      <DownloadIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete" arrow>
                    <IconButton size="small" color="error" onClick={() => setPendingDelete(d)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete document"
        message={`Delete "${pendingDelete?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (pendingDelete) await del.mutateAsync(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </Box>
  );
}
