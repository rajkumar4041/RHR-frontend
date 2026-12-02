import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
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
import AddIcon from '@mui/icons-material/Add';
import KeyIcon from '@mui/icons-material/VpnKeyOutlined';
import PhoneIcon from '@mui/icons-material/PhonelinkRingOutlined';
import GroupIcon from '@mui/icons-material/GroupOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import ContentCopyIcon from '@mui/icons-material/ContentCopyOutlined';
import { SearchSelect } from '@/components/SearchSelect';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useEmployees } from '@/features/employees/employeeApi';
import { errorMessage } from '@/lib/axios';
import {
  useDevices,
  useRegisterDevice,
  useRotateDeviceToken,
  useSetDeviceActive,
  useDeleteDevice,
  useEnrollments,
  useAddEnrollment,
  useDeleteEnrollment,
  useSimulateSwipe,
  type Device,
} from './deviceApi';

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : 'never');

export function DevicesPanel() {
  const { data: devices, isLoading } = useDevices();
  const register = useRegisterDevice();
  const rotate = useRotateDeviceToken();
  const setActive = useSetDeviceActive();
  const del = useDeleteDevice();

  const [registerOpen, setRegisterOpen] = useState(false);
  const [form, setForm] = useState({ name: '', location: '', deviceIdentifier: '' });
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enrollDevice, setEnrollDevice] = useState<Device | null>(null);
  const [simulateDevice, setSimulateDevice] = useState<Device | null>(null);
  const [toDelete, setToDelete] = useState<Device | null>(null);

  const copy = (text: string) => navigator.clipboard?.writeText(text);

  const submitRegister = async () => {
    setError(null);
    try {
      const res = await register.mutateAsync({
        name: form.name.trim(),
        location: form.location.trim() || undefined,
        deviceIdentifier: form.deviceIdentifier.trim(),
      });
      setRegisterOpen(false);
      setForm({ name: '', location: '', deviceIdentifier: '' });
      setToken(res.token);
    } catch (err) {
      setError(errorMessage(err, 'Could not register device'));
    }
  };

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
        <Box>
          <Typography variant="h6">Punch devices</Typography>
          <Typography variant="caption" color="text.secondary">
            Biometric / card / face machines that push attendance. Map each device user id to an employee.
          </Typography>
        </Box>
        <Button startIcon={<AddIcon />} variant="contained" onClick={() => setRegisterOpen(true)}>
          Register device
        </Button>
      </Stack>

      {isLoading ? null : (devices ?? []).length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
          No devices registered yet.
        </Typography>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Device</TableCell>
              <TableCell>Identifier</TableCell>
              <TableCell>Last seen</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(devices ?? []).map((d) => (
              <TableRow key={d.id} hover>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {d.name}
                  </Typography>
                  {d.location && (
                    <Typography variant="caption" color="text.secondary">
                      {d.location}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>{d.deviceIdentifier}</TableCell>
                <TableCell>{fmt(d.lastSeenAt)}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={d.active ? 'Active' : 'Disabled'}
                    color={d.active ? 'success' : 'default'}
                    variant="outlined"
                  />
                </TableCell>
                <TableCell align="right">
                  <Tooltip title="Enrollments" arrow>
                    <IconButton size="small" onClick={() => setEnrollDevice(d)}>
                      <GroupIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Simulate a swipe" arrow>
                    <IconButton size="small" onClick={() => setSimulateDevice(d)}>
                      <PhoneIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Rotate token" arrow>
                    <IconButton
                      size="small"
                      onClick={async () => setToken((await rotate.mutateAsync(d.id)).token)}
                    >
                      <KeyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Button
                    size="small"
                    onClick={() => setActive.mutate({ deviceId: d.id, active: !d.active })}
                  >
                    {d.active ? 'Disable' : 'Enable'}
                  </Button>
                  <Tooltip title="Delete" arrow>
                    <IconButton size="small" color="error" onClick={() => setToDelete(d)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* Register dialog */}
      <Dialog open={registerOpen} onClose={() => setRegisterOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Register device</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} fullWidth autoFocus />
            <TextField label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} fullWidth />
            <TextField
              label="Device identifier"
              placeholder="e.g. GATE-01"
              value={form.deviceIdentifier}
              onChange={(e) => setForm({ ...form, deviceIdentifier: e.target.value })}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setRegisterOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={register.isPending || !form.name.trim() || !form.deviceIdentifier.trim()}
            onClick={submitRegister}
          >
            {register.isPending ? 'Registering…' : 'Register'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Token shown once */}
      <Dialog open={Boolean(token)} onClose={() => setToken(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Device token</DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            Copy this token now — it's shown only once. The device sends it in the{' '}
            <code>X-Device-Token</code> header.
          </Alert>
          <Stack direction="row" spacing={1} alignItems="center">
            <TextField value={token ?? ''} fullWidth size="small" InputProps={{ readOnly: true }} />
            <Tooltip title="Copy" arrow>
              <IconButton onClick={() => token && copy(token)}>
                <ContentCopyIcon />
              </IconButton>
            </Tooltip>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="contained" onClick={() => setToken(null)}>
            Done
          </Button>
        </DialogActions>
      </Dialog>

      {enrollDevice && (
        <EnrollmentsDialog device={enrollDevice} onClose={() => setEnrollDevice(null)} />
      )}
      {simulateDevice && (
        <SimulateDialog device={simulateDevice} onClose={() => setSimulateDevice(null)} />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete device"
        message={`Delete "${toDelete?.name}"? Its enrollments are removed too.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (toDelete) await del.mutateAsync(toDelete.id);
          setToDelete(null);
        }}
      />
    </Paper>
  );
}

function EnrollmentsDialog({ device, onClose }: { device: Device; onClose: () => void }) {
  const { data: enrollments } = useEnrollments(device.id);
  const add = useAddEnrollment(device.id);
  const del = useDeleteEnrollment(device.id);
  const employees = useEmployees({ page: 0, size: 200 });
  const [userId, setUserId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const employeeOptions = useMemo(
    () =>
      (employees.data?.content ?? []).map((e) => ({
        value: e.id,
        label: `${e.firstName ?? ''} ${e.lastName ?? ''}`.trim() || e.employeeCode || e.email,
      })),
    [employees.data],
  );

  const submit = async () => {
    setError(null);
    try {
      await add.mutateAsync({ externalUserId: userId.trim(), employeeId });
      setUserId('');
      setEmployeeId('');
    } catch (err) {
      setError(errorMessage(err, 'Could not add enrollment'));
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        Enrollments — {device.name}
        <Typography variant="caption" color="text.secondary" display="block">
          Map the id a person is enrolled as on the device to their employee record.
        </Typography>
      </DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 1.5 }}>
            {error}
          </Alert>
        )}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
          <TextField
            label="Device user id"
            placeholder="e.g. 1001"
            size="small"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            sx={{ minWidth: 160 }}
          />
          <SearchSelect
            label="Employee"
            size="small"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            options={employeeOptions}
            sx={{ minWidth: 220 }}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            disabled={add.isPending || !userId.trim() || !employeeId}
            onClick={submit}
          >
            Add
          </Button>
        </Stack>

        {(enrollments ?? []).length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No enrollments yet.
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Device user id</TableCell>
                <TableCell>Employee</TableCell>
                <TableCell align="right" />
              </TableRow>
            </TableHead>
            <TableBody>
              {(enrollments ?? []).map((en) => (
                <TableRow key={en.id} hover>
                  <TableCell>{en.externalUserId}</TableCell>
                  <TableCell>{en.employeeName}</TableCell>
                  <TableCell align="right">
                    <IconButton size="small" color="error" onClick={() => del.mutate(en.id)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

function SimulateDialog({ device, onClose }: { device: Device; onClose: () => void }) {
  const simulate = useSimulateSwipe();
  const [token, setToken] = useState('');
  const [userId, setUserId] = useState('');
  const [type, setType] = useState<'' | 'IN' | 'OUT'>('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setResult(null);
    try {
      const r = await simulate.mutateAsync({
        token: token.trim(),
        userId: userId.trim(),
        type: type || undefined,
      });
      setResult(
        `accepted ${r.accepted}, duplicate ${r.duplicates}` +
          (r.unresolved.length ? `, unknown user ${r.unresolved.join(', ')}` : ''),
      );
    } catch (err) {
      setError(errorMessage(err, 'Push failed — check the token'));
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>
        Simulate a swipe — {device.name}
        <Typography variant="caption" color="text.secondary" display="block">
          Acts as the machine: paste the device token, pick a user id, and push a punch. Works from
          any device, including your phone's browser.
        </Typography>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {result && <Alert severity="success">{result}</Alert>}
          <TextField
            label="Device token"
            placeholder="rhrdev_…"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            fullWidth
          />
          <TextField
            label="Device user id"
            placeholder="e.g. 1001"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            fullWidth
          />
          <SearchSelect
            label="Type (optional — auto if blank)"
            value={type}
            onChange={(e) => setType(e.target.value as '' | 'IN' | 'OUT')}
            options={[
              { value: '', label: 'Auto (alternate IN/OUT)' },
              { value: 'IN', label: 'IN' },
              { value: 'OUT', label: 'OUT' },
            ]}
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Close
        </Button>
        <Button variant="contained" disabled={simulate.isPending || !token.trim() || !userId.trim()} onClick={submit}>
          {simulate.isPending ? 'Pushing…' : 'Push swipe'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
