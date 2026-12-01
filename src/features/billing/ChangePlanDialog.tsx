import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForwardOutlined';
import AllInclusiveIcon from '@mui/icons-material/AllInclusiveOutlined';
import GroupsIcon from '@mui/icons-material/GroupsOutlined';
import MarkEmailReadIcon from '@mui/icons-material/MarkEmailReadOutlined';
import { useRequestPlanChange } from './billingApi';
import { errorMessage } from '@/lib/axios';

type PlanType = 'UNLIMITED' | 'PER_EMPLOYEE';

function PlanCard({
  selected,
  onClick,
  icon,
  title,
  desc,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <Box
      role="button"
      onClick={onClick}
      sx={{
        flex: 1,
        p: 2.5,
        border: '2px solid',
        borderColor: selected ? 'primary.main' : 'divider',
        borderRadius: 2,
        cursor: 'pointer',
        bgcolor: selected ? 'action.hover' : 'transparent',
        transition: 'border-color 120ms',
      }}
    >
      <Stack spacing={1} alignItems="flex-start">
        {icon}
        <Typography fontWeight={700}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">
          {desc}
        </Typography>
      </Stack>
    </Box>
  );
}

export function ChangePlanDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const request = useRequestPlanChange();
  const [planType, setPlanType] = useState<PlanType | null>(null);
  const [employees, setEmployees] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const close = () => {
    setSent(false);
    setPlanType(null);
    setEmployees('');
    setError(null);
    onClose();
  };

  const submit = async () => {
    setError(null);
    if (!planType) {
      setError('Choose a plan.');
      return;
    }
    const count = planType === 'PER_EMPLOYEE' ? Number(employees) : undefined;
    if (planType === 'PER_EMPLOYEE' && (!count || count < 1)) {
      setError('Enter how many employees you have.');
      return;
    }
    try {
      await request.mutateAsync({ planType, employeeCount: count });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err, 'Could not send your request'));
    }
  };

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth>
      <DialogTitle>Contact to change plan</DialogTitle>
      <DialogContent>
        {sent ? (
          <Stack spacing={1.5} alignItems="center" sx={{ py: 2, textAlign: 'center' }}>
            <MarkEmailReadIcon color="success" sx={{ fontSize: 44 }} />
            <Typography variant="h6">Thank you for choosing!</Typography>
            <Typography variant="body2" color="text.secondary">
              We've emailed you a confirmation. Our team will contact you soon to finalise and
              activate your plan.
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <Typography variant="body2" color="text.secondary">
              Pick the plan that fits your team. We'll email you and reach out to set it up.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <PlanCard
                selected={planType === 'UNLIMITED'}
                onClick={() => setPlanType('UNLIMITED')}
                icon={<AllInclusiveIcon color={planType === 'UNLIMITED' ? 'primary' : 'inherit'} />}
                title="Unlimited"
                desc="Add as many employees as you need — no per-head limit."
              />
              <PlanCard
                selected={planType === 'PER_EMPLOYEE'}
                onClick={() => setPlanType('PER_EMPLOYEE')}
                icon={<GroupsIcon color={planType === 'PER_EMPLOYEE' ? 'primary' : 'inherit'} />}
                title="As per employees"
                desc="Pay for the number of employees you have."
              />
            </Stack>
            {planType === 'PER_EMPLOYEE' && (
              <TextField
                type="number"
                label="Number of employees"
                value={employees}
                onChange={(e) => setEmployees(e.target.value)}
                inputProps={{ min: 1 }}
                fullWidth
                autoFocus
              />
            )}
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
            <Button
              onClick={submit}
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              disabled={!planType || request.isPending}
            >
              {request.isPending ? 'Sending…' : 'Send email for this plan'}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}
