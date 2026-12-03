import { useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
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
import { SearchSelect } from '@/components/SearchSelect';
import { useAssignSalaryStructure } from './payrollApi';
import { useEmployees } from '@/features/employees/employeeApi';
import type { SalaryStructurePayload } from '@/types/payroll';
import { errorMessage } from '@/lib/axios';

interface Props {
  open: boolean;
  onClose: () => void;
}

const schema = Yup.object({
  employeeId: Yup.string().required('Required'),
  basic: Yup.number().typeError('Enter a number').min(0, 'Must be ≥ 0').required('Required'),
  hra: Yup.number().typeError('Enter a number').min(0, 'Must be ≥ 0').required('Required'),
  allowances: Yup.number().typeError('Enter a number').min(0, 'Must be ≥ 0').required('Required'),
  variable: Yup.number().typeError('Enter a number').min(0, 'Must be ≥ 0'),
  deductions: Yup.number().typeError('Enter a number').min(0, 'Must be ≥ 0').required('Required'),
  effectiveFrom: Yup.string().required('Required'),
});

export function SalaryStructureDialog({ open, onClose }: Props) {
  const assign = useAssignSalaryStructure();
  const { data: employees } = useEmployees({ page: 0, size: 100 });
  const [serverError, setServerError] = useState<string | null>(null);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      employeeId: '',
      period: 'MONTHLY',
      basic: '',
      hra: '',
      allowances: '',
      variable: '',
      deductions: '',
      effectiveFrom: '',
    },
    validationSchema: schema,
    onSubmit: async (values, helpers) => {
      setServerError(null);
      // Structures are stored monthly; convert yearly inputs down.
      const div = values.period === 'YEARLY' ? 12 : 1;
      const monthly = (v: string | number) => Math.round((Number(v || 0) / div) * 100) / 100;
      const payload: SalaryStructurePayload = {
        employeeId: values.employeeId,
        basic: monthly(values.basic),
        hra: monthly(values.hra),
        allowances: monthly(values.allowances),
        variable: monthly(values.variable),
        deductions: monthly(values.deductions),
        effectiveFrom: values.effectiveFrom,
      };
      try {
        await assign.mutateAsync(payload);
        helpers.resetForm();
        onClose();
      } catch (err) {
        setServerError(errorMessage(err, 'Save failed'));
      }
    },
  });

  const text = (name: keyof typeof formik.values) => ({
    name,
    value: formik.values[name],
    onChange: formik.handleChange,
    onBlur: formik.handleBlur,
    error: Boolean(formik.touched[name] && formik.errors[name]),
    helperText: (formik.touched[name] && formik.errors[name]) as string | undefined,
    fullWidth: true,
  });

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={formik.handleSubmit} noValidate>
        <DialogTitle>Assign salary structure</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <SearchSelect
              label="Employee"
              {...text('employeeId')}
              options={[
                { value: '', label: '—' },
                ...(employees?.content ?? []).map((e) => ({
                  value: String(e.id),
                  label: `${e.firstName} ${e.lastName} (${e.employeeCode})`,
                })),
              ]}
            />
            <SearchSelect
              label="Amounts are"
              disableClearable
              {...text('period')}
              options={[
                { value: 'MONTHLY', label: 'Monthly' },
                { value: 'YEARLY', label: 'Yearly (per annum)' },
              ]}
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,1fr)' }, gap: 2 }}>
              <TextField label="Basic" type="number" {...text('basic')} />
              <TextField label="HRA" type="number" {...text('hra')} />
              <TextField label="Allowances" type="number" {...text('allowances')} />
              <TextField label="Variable" type="number" {...text('variable')} />
              <TextField label="Deductions" type="number" {...text('deductions')} />
            </Box>
            {formik.values.period === 'YEARLY' && (
              <Typography variant="caption" color="text.secondary">
                Yearly amounts are divided by 12 and stored as monthly figures.
              </Typography>
            )}
            <TextField
              label="Effective from"
              type="date"
              InputLabelProps={{ shrink: true }}
              {...text('effectiveFrom')}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
            {formik.isSubmitting ? 'Saving…' : 'Assign'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
