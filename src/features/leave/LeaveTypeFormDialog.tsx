import { useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
} from '@mui/material';
import { useCreateLeaveType, useUpdateLeaveType } from './leaveApi';
import type { LeaveType } from '@/types/leave';
import { errorMessage } from '@/lib/axios';

const schema = Yup.object({
  name: Yup.string().trim().required('Required').max(100),
  code: Yup.string().trim().required('Required').max(40),
  daysPerYear: Yup.number().typeError('Enter a number').min(0, 'Must be ≥ 0').required('Required'),
});

interface Props {
  open: boolean;
  type?: LeaveType | null;
  onClose: () => void;
  /** Called with the created/updated type's id. */
  onSaved?: (id: string) => void;
}

/** Add or edit a single leave type. */
export function LeaveTypeFormDialog({ open, type, onClose, onSaved }: Props) {
  const editing = Boolean(type);
  const create = useCreateLeaveType();
  const update = useUpdateLeaveType(type?.id ?? '');
  const [serverError, setServerError] = useState<string | null>(null);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: type?.name ?? '',
      code: type?.code ?? '',
      daysPerYear: type?.daysPerYear ?? 0,
      paid: type?.paid ?? true,
      carryForward: type?.carryForward ?? false,
    },
    validationSchema: schema,
    onSubmit: async (values, helpers) => {
      setServerError(null);
      const payload = { ...values, daysPerYear: Number(values.daysPerYear) };
      try {
        const saved = editing ? await update.mutateAsync(payload) : await create.mutateAsync(payload);
        helpers.resetForm();
        onSaved?.(saved.id);
        onClose();
      } catch (err) {
        setServerError(errorMessage(err, 'Could not save leave type'));
      }
    },
  });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <form onSubmit={formik.handleSubmit} noValidate>
        <DialogTitle>{editing ? 'Edit leave type' : 'Add leave type'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <Stack direction="row" spacing={2}>
              <TextField
                label="Name"
                name="name"
                value={formik.values.name}
                onChange={formik.handleChange}
                error={Boolean(formik.touched.name && formik.errors.name)}
                helperText={formik.touched.name && formik.errors.name}
                fullWidth
                autoFocus
              />
              <TextField
                label="Code"
                name="code"
                value={formik.values.code}
                onChange={(e) => formik.setFieldValue('code', e.target.value.toUpperCase())}
                error={Boolean(formik.touched.code && formik.errors.code)}
                helperText={formik.touched.code && formik.errors.code}
                fullWidth
              />
            </Stack>
            <TextField
              label="Days per year"
              name="daysPerYear"
              type="number"
              value={formik.values.daysPerYear}
              onChange={formik.handleChange}
              error={Boolean(formik.touched.daysPerYear && formik.errors.daysPerYear)}
              helperText={formik.touched.daysPerYear && formik.errors.daysPerYear}
            />
            <Stack direction="row" spacing={2}>
              <FormControlLabel
                control={<Switch name="paid" checked={formik.values.paid} onChange={formik.handleChange} />}
                label="Paid"
              />
              <FormControlLabel
                control={
                  <Switch name="carryForward" checked={formik.values.carryForward} onChange={formik.handleChange} />
                }
                label="Carry forward"
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
            {formik.isSubmitting ? 'Saving…' : editing ? 'Save changes' : 'Add type'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
