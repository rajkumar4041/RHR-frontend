import { useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import AddIcon from '@mui/icons-material/AddOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import {
  useAttendanceRules,
  useUpsertAttendanceRule,
  useDeleteAttendanceRule,
  type AttendanceCalcMode,
  type AttendanceRule,
} from './attendanceApi';
import { ConfirmDialog } from '@/components/ConfirmDialog';

const MODE_LABEL: Record<AttendanceCalcMode, string> = {
  FIRST_LAST_SPAN: 'First in → last out (span)',
  ON_DESK: 'On-desk (sum of in/out pairs)',
  FIRST_PUNCH_FIXED: 'From first punch-in',
};

// Company roles a rule can override (platform SUPER_ADMIN excluded).
const ROLE_OPTIONS = [
  'COMPANY_ADMIN',
  'HR_MANAGER',
  'HR_EXECUTIVE',
  'DEPARTMENT_MANAGER',
  'TEAM_LEADER',
  'PAYROLL_MANAGER',
  'FINANCE_MANAGER',
  'RECRUITER',
  'EMPLOYEE',
];

interface Draft {
  id?: string;
  roleCode: string; // '' = company default
  calcMode: AttendanceCalcMode;
  fullDayHours: string;
  halfDayHours: string;
}

const EMPTY: Draft = { roleCode: '', calcMode: 'FIRST_LAST_SPAN', fullDayHours: '8', halfDayHours: '4' };

export function AttendanceRules() {
  const { data: rules, isLoading } = useAttendanceRules();
  const upsert = useUpsertAttendanceRule();
  const del = useDeleteAttendanceRule();

  const [draft, setDraft] = useState<Draft | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AttendanceRule | null>(null);

  const existingRoles = new Set((rules ?? []).map((r) => r.roleCode ?? ''));
  const hasDefault = existingRoles.has('');

  const openEdit = (r: AttendanceRule) =>
    setDraft({
      id: r.id,
      roleCode: r.roleCode ?? '',
      calcMode: r.calcMode,
      fullDayHours: String(r.fullDayHours),
      halfDayHours: String(r.halfDayHours),
    });

  const save = async () => {
    if (!draft) return;
    await upsert.mutateAsync({
      roleCode: draft.roleCode || null,
      calcMode: draft.calcMode,
      fullDayHours: Number(draft.fullDayHours),
      halfDayHours: Number(draft.halfDayHours),
    });
    setDraft(null);
  };

  const invalid =
    draft != null &&
    (Number.isNaN(Number(draft.fullDayHours)) ||
      Number.isNaN(Number(draft.halfDayHours)) ||
      Number(draft.fullDayHours) < Number(draft.halfDayHours));

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 2 }}>
        <Box>
          <Typography variant="subtitle1" fontWeight={700}>
            Attendance rules
          </Typography>
          <Typography variant="caption" color="text.secondary">
            How punches become worked hours. A role rule overrides the company default for that role.
          </Typography>
        </Box>
        <Button startIcon={<AddIcon />} onClick={() => setDraft({ ...EMPTY, roleCode: hasDefault ? 'EMPLOYEE' : '' })}>
          Add rule
        </Button>
      </Stack>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Applies to</TableCell>
            <TableCell>Calculation</TableCell>
            <TableCell align="right">Full day (h)</TableCell>
            <TableCell align="right">Half day (h)</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={5}>Loading…</TableCell>
            </TableRow>
          ) : (rules ?? []).length === 0 ? (
            <TableRow>
              <TableCell colSpan={5}>
                <Typography variant="body2" color="text.secondary">
                  No rules yet — the built-in default (8h full / 4h half, first-to-last span) applies.
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            (rules ?? []).map((r) => (
              <TableRow key={r.id} hover>
                <TableCell>{r.roleCode ?? 'Company default'}</TableCell>
                <TableCell>{MODE_LABEL[r.calcMode]}</TableCell>
                <TableCell align="right">{r.fullDayHours}</TableCell>
                <TableCell align="right">{r.halfDayHours}</TableCell>
                <TableCell align="right">
                  <Tooltip title="Edit" arrow>
                    <IconButton size="small" onClick={() => openEdit(r)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {r.roleCode && (
                    <Tooltip title="Remove override" arrow>
                      <IconButton size="small" color="error" onClick={() => setPendingDelete(r)}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <Dialog open={Boolean(draft)} onClose={() => setDraft(null)} fullWidth maxWidth="sm">
        <DialogTitle>{draft?.id ? 'Edit attendance rule' : 'Add attendance rule'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <TextField
              select
              label="Applies to"
              value={draft?.roleCode ?? ''}
              // The scope (default vs role) is the rule's key — only choose it when creating.
              disabled={Boolean(draft?.id)}
              onChange={(e) => setDraft((d) => (d ? { ...d, roleCode: e.target.value } : d))}
              helperText="Company default applies to everyone unless a role rule overrides it."
            >
              <MenuItem value="">Company default</MenuItem>
              {ROLE_OPTIONS.map((role) => (
                <MenuItem key={role} value={role}>
                  {role}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Calculation"
              value={draft?.calcMode ?? 'FIRST_LAST_SPAN'}
              onChange={(e) =>
                setDraft((d) => (d ? { ...d, calcMode: e.target.value as AttendanceCalcMode } : d))
              }
            >
              {(Object.keys(MODE_LABEL) as AttendanceCalcMode[]).map((m) => (
                <MenuItem key={m} value={m}>
                  {MODE_LABEL[m]}
                </MenuItem>
              ))}
            </TextField>

            <Stack direction="row" spacing={2}>
              <TextField
                type="number"
                label="Full day (hours)"
                value={draft?.fullDayHours ?? ''}
                onChange={(e) => setDraft((d) => (d ? { ...d, fullDayHours: e.target.value } : d))}
                inputProps={{ min: 0, step: 0.5 }}
                fullWidth
              />
              <TextField
                type="number"
                label="Half day (hours)"
                value={draft?.halfDayHours ?? ''}
                onChange={(e) => setDraft((d) => (d ? { ...d, halfDayHours: e.target.value } : d))}
                inputProps={{ min: 0, step: 0.5 }}
                fullWidth
                error={invalid}
                helperText={invalid ? 'Full day must be ≥ half day' : ' '}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDraft(null)}>Cancel</Button>
          <Button variant="contained" disabled={invalid || upsert.isPending} onClick={save}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Remove rule"
        message={`Remove the ${pendingDelete?.roleCode} override? That role will fall back to the company default.`}
        confirmLabel="Remove"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (pendingDelete) await del.mutateAsync(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </Paper>
  );
}
