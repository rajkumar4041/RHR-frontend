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
import { useApplyWfh } from './requestApi';
import { errorMessage } from '@/lib/axios';

/** Request work from home for a date range. */
export function WfhDialog({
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
  const apply = useApplyWfh();
  const [startDate, setStartDate] = useState(defaultDate ?? '');
  const [endDate, setEndDate] = useState(defaultDate ?? '');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && defaultDate) {
      setStartDate(defaultDate);
      setEndDate(defaultDate);
    }
  }, [open, defaultDate]);

  const submit = async () => {
    setError(null);
    try {
      await apply.mutateAsync({
        employeeId: employeeId ?? undefined,
        startDate,
        endDate: endDate || startDate,
        reason: reason.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not submit WFH request'));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Work from home</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <Stack direction="row" spacing={2}>
            <TextField
              label="From"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              fullWidth
            />
            <TextField
              label="To"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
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
        <Button onClick={submit} variant="contained" disabled={!startDate || apply.isPending}>
          {apply.isPending ? 'Submitting…' : 'Submit'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
