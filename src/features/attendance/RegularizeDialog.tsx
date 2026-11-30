import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material';
import { useApplyRegularization } from './requestApi';
import { errorMessage } from '@/lib/axios';

/** Request an attendance correction (missed/incorrect punch). */
export function RegularizeDialog({
  open,
  employeeId,
  defaultDate,
  onClose,
}: {
  open: boolean;
  employeeId?: string | null;
  defaultDate?: string;
  onClose: () => void;
}) {
  const apply = useApplyRegularization();
  const [workDate, setWorkDate] = useState(defaultDate ?? '');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && defaultDate) setWorkDate(defaultDate);
  }, [open, defaultDate]);

  const toIso = (date: string, time: string) => (date && time ? new Date(`${date}T${time}`).toISOString() : undefined);

  const submit = async () => {
    setError(null);
    try {
      await apply.mutateAsync({
        employeeId: employeeId ?? undefined,
        workDate,
        checkIn: toIso(workDate, checkIn),
        checkOut: toIso(workDate, checkOut),
        reason: reason.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not submit regularization'));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Regularize attendance</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Date"
            type="date"
            InputLabelProps={{ shrink: true }}
            value={workDate}
            onChange={(e) => setWorkDate(e.target.value)}
            fullWidth
          />
          <Stack direction="row" spacing={2}>
            <TextField
              label="Check in"
              type="time"
              InputLabelProps={{ shrink: true }}
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              fullWidth
            />
            <TextField
              label="Check out"
              type="time"
              InputLabelProps={{ shrink: true }}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              fullWidth
            />
          </Stack>
          <TextField
            label="Reason"
            multiline
            minRows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button onClick={submit} variant="contained" disabled={!workDate || apply.isPending}>
          {apply.isPending ? 'Submitting…' : 'Submit'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
