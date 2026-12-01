import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import FingerprintIcon from '@mui/icons-material/Fingerprint';
import { useMyDay, usePunch } from '@/features/attendance/attendanceApi';
import type { HomeData } from '../dashboardApi';

function time(iso?: string | null): string {
  return iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—';
}

/** Home punch widget — supports multiple punch in/out through the day. */
export function PunchCard({ home }: { home?: HomeData }) {
  const canPunch = Boolean(home?.employeeId);
  const { data } = useMyDay();
  const punch = usePunch();

  const punches = data?.punches ?? [];
  const onTheClock = data?.nextPunchType === 'OUT'; // last punch was an IN
  const last = punches[punches.length - 1];
  const hours = Number(data?.hoursWorked ?? 0);

  const statusLine = !canPunch
    ? 'No employee record linked to your account'
    : punches.length === 0
      ? 'You have not punched in today'
      : `${onTheClock ? 'Punched in' : 'Last out'} at ${time(last?.punchAt)} · ${hours.toFixed(2)}h today`;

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
              color: onTheClock ? 'success.main' : 'primary.main',
              bgcolor: onTheClock ? 'success.light' : 'action.hover',
            }}
          >
            <FingerprintIcon />
          </Box>
          <Box>
            <Typography variant="subtitle1" fontWeight={700}>
              {onTheClock ? 'On the clock' : punches.length ? 'On a break' : 'Punch in'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {statusLine}
            </Typography>
          </Box>
        </Stack>

        {canPunch && (
          <Button
            variant="contained"
            color={onTheClock ? 'error' : 'primary'}
            disableElevation
            disabled={punch.isPending}
            onClick={() => punch.mutate()}
            sx={onTheClock ? undefined : { background: 'linear-gradient(135deg, #1e1b4b, #4f46e5)' }}
          >
            {punch.isPending ? 'Saving…' : onTheClock ? 'Punch out' : 'Punch in'}
          </Button>
        )}
      </Stack>

      {canPunch && punches.length > 0 && (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
          {punches.map((p) => (
            <Chip
              key={p.id}
              size="small"
              variant="outlined"
              color={p.type === 'IN' ? 'primary' : 'default'}
              label={`${p.type === 'IN' ? 'In' : 'Out'} ${time(p.punchAt)}`}
            />
          ))}
        </Stack>
      )}
    </Paper>
  );
}
