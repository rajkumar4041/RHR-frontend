import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import MarkEmailReadIcon from '@mui/icons-material/MarkEmailReadOutlined';
import { useRequestPlanChange, usePlans } from './billingApi';
import { errorMessage } from '@/lib/axios';

export function ChangePlanDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: plans } = usePlans();
  const request = useRequestPlanChange();
  const [planCode, setPlanCode] = useState('');
  const [billingCycle, setBillingCycle] = useState('MONTHLY');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const close = () => {
    setSent(false);
    setPlanCode('');
    setError(null);
    onClose();
  };

  const submit = async () => {
    setError(null);
    try {
      await request.mutateAsync({ planCode, billingCycle });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err, 'Could not send your request'));
    }
  };

  return (
    <Dialog open={open} onClose={close} maxWidth="xs" fullWidth>
      <DialogTitle>Contact to change plan</DialogTitle>
      <DialogContent>
        {sent ? (
          <Stack spacing={1.5} alignItems="center" sx={{ py: 2, textAlign: 'center' }}>
            <MarkEmailReadIcon color="success" sx={{ fontSize: 44 }} />
            <Typography variant="h6">Request sent</Typography>
            <Typography variant="body2" color="text.secondary">
              The administrator will contact you for the plan change.
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <Typography variant="body2" color="text.secondary">
              Pick the plan you'd like. We'll send your company details to our team and they'll reach
              out to activate it.
            </Typography>
            <TextField select label="Plan" value={planCode} onChange={(e) => setPlanCode(e.target.value)} fullWidth>
              {(plans ?? []).map((p) => (
                <MenuItem key={p.id} value={p.code}>
                  <Box>
                    <Typography variant="body2">{p.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {p.currency} {p.priceMonthly}/mo · {p.priceAnnual}/yr
                    </Typography>
                  </Box>
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Billing cycle"
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value)}
              fullWidth
            >
              <MenuItem value="MONTHLY">Monthly</MenuItem>
              <MenuItem value="ANNUAL">Annual</MenuItem>
            </TextField>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        {sent ? (
          <Button onClick={close} variant="contained">
            Done
          </Button>
        ) : (
          <>
            <Button onClick={close} color="inherit">
              Cancel
            </Button>
            <Button onClick={submit} variant="contained" disabled={!planCode || request.isPending}>
              {request.isPending ? 'Sending…' : 'Contact to change plan'}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}
