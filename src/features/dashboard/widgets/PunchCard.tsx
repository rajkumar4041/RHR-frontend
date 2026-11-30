import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import FingerprintIcon from '@mui/icons-material/Fingerprint';
import { usePunch, type HomeData } from '../dashboardApi';

function time(iso?: string | null): string {
  return iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';
}

export function PunchCard({ home }: { home?: HomeData }) {
  const punch = home?.punch;
  const { checkIn, checkOut } = usePunch(home?.employeeId ?? null);

  const canPunch = Boolean(home?.employeeId);
  const isCheckedIn = punch?.checkedIn ?? false;
  const hasCheckedOut = Boolean(punch?.checkOutAt);

  const statusLine = !canPunch
    ? 'No employee record linked to your account'
    : hasCheckedOut
      ? `Punched out at ${time(punch?.checkOutAt)}`
      : isCheckedIn
        ? `Punched in at ${time(punch?.checkInAt)}`
        : 'You have not punched in today';

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, p: 2.5 }}>
      <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 46,
              height: 46,
              borderRadius: 2,
              display: 'grid',
              placeItems: 'center',
              color: isCheckedIn ? 'success.main' : 'primary.main',
              bgcolor: isCheckedIn ? 'success.light' : 'action.hover',
            }}
          >
            <FingerprintIcon />
          </Box>
          <Box>
            <Typography variant="subtitle1" fontWeight={700}>
              {hasCheckedOut ? 'Day complete' : isCheckedIn ? 'On the clock' : 'Punch in'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {statusLine}
            </Typography>
          </Box>
        </Stack>

        {canPunch && !hasCheckedOut && (
          isCheckedIn ? (
            <Button
              variant="contained"
              color="error"
              disableElevation
              disabled={checkOut.isPending}
              onClick={() => checkOut.mutate()}
            >
              {checkOut.isPending ? 'Punching out…' : 'Punch out'}
            </Button>
          ) : (
            <Button
              variant="contained"
              disableElevation
              disabled={checkIn.isPending}
              onClick={() => checkIn.mutate()}
              sx={{ background: 'linear-gradient(135deg, #1e1b4b, #4f46e5)' }}
            >
              {checkIn.isPending ? 'Punching in…' : 'Punch in'}
            </Button>
          )
        )}
      </Stack>
    </Paper>
  );
}
