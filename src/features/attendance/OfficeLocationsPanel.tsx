import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Switch,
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
import MyLocationIcon from '@mui/icons-material/MyLocation';
import {
  useOfficeLocations,
  useSaveOfficeLocation,
  useDeleteOfficeLocation,
  type OfficeLocation,
} from './attendanceApi';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { getCurrentCoords } from '@/lib/geolocation';
import { useCompanySettings, useSetGeofencePunchOut } from '@/features/settings/settingsApi';

interface Draft {
  id?: string;
  name: string;
  latitude: string;
  longitude: string;
  radiusMeters: string;
  active: boolean;
}

const EMPTY: Draft = { name: '', latitude: '', longitude: '', radiusMeters: '150', active: true };

export function OfficeLocationsPanel() {
  const { data: locations, isLoading } = useOfficeLocations();
  const save = useSaveOfficeLocation();
  const del = useDeleteOfficeLocation();
  const { data: settings } = useCompanySettings();
  const setGeofenceOut = useSetGeofencePunchOut();

  const [draft, setDraft] = useState<Draft | null>(null);
  const [pendingDelete, setPendingDelete] = useState<OfficeLocation | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const openEdit = (o: OfficeLocation) =>
    setDraft({
      id: o.id,
      name: o.name,
      latitude: String(o.latitude),
      longitude: String(o.longitude),
      radiusMeters: String(o.radiusMeters),
      active: o.active,
    });

  const useMyLocation = async () => {
    setGeoError(null);
    setLocating(true);
    try {
      const c = await getCurrentCoords();
      setDraft((d) =>
        d ? { ...d, latitude: c.latitude.toFixed(6), longitude: c.longitude.toFixed(6) } : d,
      );
    } catch (err) {
      setGeoError(err instanceof Error ? err.message : 'Could not read your location.');
    } finally {
      setLocating(false);
    }
  };

  const lat = draft ? Number(draft.latitude) : NaN;
  const lng = draft ? Number(draft.longitude) : NaN;
  const radius = draft ? Number(draft.radiusMeters) : NaN;
  const invalid =
    draft != null &&
    (!draft.name.trim() ||
      Number.isNaN(lat) ||
      lat < -90 ||
      lat > 90 ||
      Number.isNaN(lng) ||
      lng < -180 ||
      lng > 180 ||
      Number.isNaN(radius) ||
      radius < 10);

  const submit = async () => {
    if (!draft || invalid) return;
    await save.mutateAsync({
      id: draft.id,
      name: draft.name.trim(),
      latitude: lat,
      longitude: lng,
      radiusMeters: Math.round(radius),
      active: draft.active,
    });
    setDraft(null);
  };

  const openAdd = () => {
    setGeoError(null);
    setDraft({ ...EMPTY });
  };

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 2 }}>
        <Box>
          <Typography variant="subtitle1" fontWeight={700}>
            Office locations
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Employees can punch only within these areas. With none set, punching is unrestricted.
            Approved work-from-home always bypasses this.
          </Typography>
        </Box>
        <Button startIcon={<AddIcon />} onClick={openAdd}>
          Add location
        </Button>
      </Stack>

      <Box sx={{ px: 2, pb: 1 }}>
        <FormControlLabel
          control={
            <Switch
              checked={settings?.geofencePunchOutEnabled ?? false}
              disabled={!settings || setGeofenceOut.isPending}
              onChange={(e) => setGeofenceOut.mutate(e.target.checked)}
            />
          }
          label="Also require being inside a location to punch OUT"
        />
        <Typography variant="caption" color="text.secondary" display="block">
          Off by default — punch-in is always checked; leave off so people can clock out from anywhere.
        </Typography>
      </Box>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Coordinates</TableCell>
            <TableCell align="right">Radius (m)</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={5}>Loading…</TableCell>
            </TableRow>
          ) : (locations ?? []).length === 0 ? (
            <TableRow>
              <TableCell colSpan={5}>
                <Typography variant="body2" color="text.secondary">
                  No office locations — punching works from anywhere.
                </Typography>
              </TableCell>
            </TableRow>
          ) : (
            (locations ?? []).map((o) => (
              <TableRow key={o.id} hover>
                <TableCell>{o.name}</TableCell>
                <TableCell>
                  {o.latitude.toFixed(5)}, {o.longitude.toFixed(5)}
                </TableCell>
                <TableCell align="right">{o.radiusMeters}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    variant="outlined"
                    label={o.active ? 'Active' : 'Inactive'}
                    color={o.active ? 'success' : 'default'}
                  />
                </TableCell>
                <TableCell align="right">
                  <Tooltip title="Edit" arrow>
                    <IconButton size="small" onClick={() => openEdit(o)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete" arrow>
                    <IconButton size="small" color="error" onClick={() => setPendingDelete(o)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <Dialog open={Boolean(draft)} onClose={() => setDraft(null)} fullWidth maxWidth="sm">
        <DialogTitle>{draft?.id ? 'Edit office location' : 'Add office location'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {geoError && <Alert severity="warning">{geoError}</Alert>}
            <TextField
              label="Name"
              value={draft?.name ?? ''}
              onChange={(e) => setDraft((d) => (d ? { ...d, name: e.target.value } : d))}
              fullWidth
              autoFocus
            />
            <Stack direction="row" spacing={2}>
              <TextField
                label="Latitude"
                value={draft?.latitude ?? ''}
                onChange={(e) => setDraft((d) => (d ? { ...d, latitude: e.target.value } : d))}
                fullWidth
              />
              <TextField
                label="Longitude"
                value={draft?.longitude ?? ''}
                onChange={(e) => setDraft((d) => (d ? { ...d, longitude: e.target.value } : d))}
                fullWidth
              />
            </Stack>
            <Button
              startIcon={<MyLocationIcon />}
              onClick={useMyLocation}
              disabled={locating}
              sx={{ alignSelf: 'flex-start' }}
            >
              {locating ? 'Locating…' : 'Use my current location'}
            </Button>
            <TextField
              type="number"
              label="Radius (metres)"
              value={draft?.radiusMeters ?? ''}
              onChange={(e) => setDraft((d) => (d ? { ...d, radiusMeters: e.target.value } : d))}
              inputProps={{ min: 10, step: 10 }}
              helperText="How close an employee must be to this point to punch."
              fullWidth
            />
            <FormControlLabel
              control={
                <Switch
                  checked={draft?.active ?? true}
                  onChange={(e) => setDraft((d) => (d ? { ...d, active: e.target.checked } : d))}
                />
              }
              label="Active"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDraft(null)}>Cancel</Button>
          <Button variant="contained" disabled={invalid || save.isPending} onClick={submit}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete office location"
        message={`Delete "${pendingDelete?.name}"? Employees will no longer be geofenced to this point.`}
        confirmLabel="Delete"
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
