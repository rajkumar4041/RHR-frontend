import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import LoginIcon from '@mui/icons-material/LoginOutlined';
import LogoutIcon from '@mui/icons-material/LogoutOutlined';
import SensorsIcon from '@mui/icons-material/SensorsOutlined';
import { useMyDay, usePunch } from './attendanceApi';
import { useCompanySettings } from '@/features/settings/settingsApi';
import { getCurrentCoords } from '@/lib/geolocation';
import { errorMessage } from '@/lib/axios';

const STATUS_COLOR: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
  PRESENT: 'success',
  HALF_DAY: 'warning',
  ABSENT: 'error',
  ON_LEAVE: 'default',
};

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/** Employee self-service: punch in/out any number of times today. */
export function PunchCard() {
  const { data, isLoading } = useMyDay();
  const { data: settings } = useCompanySettings();
  const punch = usePunch();
  const [error, setError] = useState<string | null>(null);

  const nextIn = data?.nextPunchType !== 'OUT';
  const hours = data?.hoursWorked ?? 0;
  // Punch-in is always geofenced; punch-out only when the company requires it.
  const needLocation = nextIn || Boolean(settings?.geofencePunchOutEnabled);

  // Only punching IN is geofenced, so we only need the location when clocking in.
  // If it can't be read we still try — the server allows it when no office
  // locations are configured and otherwise returns a clear message.
  const handlePunch = async () => {
    setError(null);
    let coords: { latitude: number; longitude: number } | undefined;
    if (needLocation) {
      try {
        coords = await getCurrentCoords();
      } catch {
        coords = undefined;
      }
    }
    try {
      await punch.mutateAsync(coords);
    } catch (err) {
      setError(errorMessage(err, 'Could not record your punch.'));
    }
  };

  return (
    <Paper elevation={0} sx={{ p: 3, border: '1px solid', borderColor: 'divider' }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={3}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
      >
        <Box>
          <Typography variant="overline" color="text.secondary">
            Today
          </Typography>
          <Stack direction="row" spacing={1.5} alignItems="baseline">
            <Typography variant="h4" fontWeight={800}>
              {Number(hours).toFixed(2)} h
            </Typography>
            {data?.status && (
              <Chip
                size="small"
                label={data.status.replace('_', ' ')}
                color={STATUS_COLOR[data.status] ?? 'default'}
                variant="outlined"
              />
            )}
          </Stack>
          <Typography variant="caption" color="text.secondary">
            {data?.checkIn ? `First in ${time(data.checkIn)}` : 'Not punched in yet'}
            {data?.checkOut ? ` · Last out ${time(data.checkOut)}` : ''}
          </Typography>
        </Box>

        <Button
          size="large"
          variant="contained"
          color={nextIn ? 'primary' : 'error'}
          startIcon={nextIn ? <LoginIcon /> : <LogoutIcon />}
          disabled={punch.isPending || isLoading}
          onClick={handlePunch}
          sx={{ minWidth: 160 }}
        >
          {punch.isPending ? (needLocation ? 'Locating…' : 'Saving…') : nextIn ? 'Punch in' : 'Punch out'}
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
          <CircularProgress size={22} />
        </Box>
      ) : data && data.punches.length > 0 ? (
        <>
          <Divider sx={{ my: 2 }} />
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {data.punches.map((p) => (
              <Tooltip
                key={p.id}
                arrow
                title={p.source === 'DEVICE' ? 'Punched on a device' : 'Self check-in'}
              >
                <Chip
                  size="small"
                  variant="outlined"
                  color={p.type === 'IN' ? 'primary' : 'default'}
                  icon={p.source === 'DEVICE' ? <SensorsIcon /> : undefined}
                  label={`${p.type === 'IN' ? 'In' : 'Out'} ${time(p.punchAt)}`}
                />
              </Tooltip>
            ))}
          </Stack>
        </>
      ) : null}
    </Paper>
  );
}
