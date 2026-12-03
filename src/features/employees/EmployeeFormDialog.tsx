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
  Checkbox,
  Divider,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import UploadIcon from '@mui/icons-material/UploadFileOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import AddIcon from '@mui/icons-material/Add';
import { SearchSelect } from '@/components/SearchSelect';
import { humanize } from '@/lib/humanize';
import {
  useCreateEmployee,
  useDepartments,
  useDesignations,
  useUpdateEmployee,
  useAdminUploadDocument,
  useInviteEmployeeLogin,
  useCreateDesignation,
} from './employeeApi';
import { useAssignSalaryStructure } from '@/features/payroll/payrollApi';
import { EmployeeDocuments } from './EmployeeDocuments';
import { AddDepartmentDialog } from './AddDepartmentDialog';
import { useHasAnyRole } from '@/features/auth/useRoles';
import { EMPLOYMENT_STATUSES, type Employee, type EmployeePayload } from '@/types/employee';
import { errorMessage } from '@/lib/axios';
import { useRef, useState } from 'react';

const DOC_CATEGORIES = [
  { value: 'AADHAAR', label: 'Aadhaar' },
  { value: 'PAN', label: 'PAN' },
  { value: 'OFFER_LETTER', label: 'Offer letter' },
  { value: 'INCREMENT_LETTER', label: 'Increment letter' },
  { value: 'EXPERIENCE_LETTER', label: 'Experience letter' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'OTHER', label: 'Other' },
];

interface Props {
  open: boolean;
  employee: Employee | null;
  onClose: () => void;
}

const schema = Yup.object({
  employeeCode: Yup.string().trim().required('Required').max(40),
  firstName: Yup.string().trim().required('Required').max(100),
  lastName: Yup.string().trim().required('Required').max(100),
  email: Yup.string().email('Invalid email').required('Required'),
  phone: Yup.string().max(30),
  dateOfJoining: Yup.string().nullable(),
  employmentStatus: Yup.string().oneOf(EMPLOYMENT_STATUSES),
});

export function EmployeeFormDialog({ open, employee, onClose }: Props) {
  const editing = Boolean(employee);
  const create = useCreateEmployee();
  const update = useUpdateEmployee(employee?.id ?? '');
  const assignSalary = useAssignSalaryStructure();
  const uploadDoc = useAdminUploadDocument();
  const hasAnyRole = useHasAnyRole();
  const canManageOrg = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE');
  const createDesignation = useCreateDesignation();
  const [addDeptOpen, setAddDeptOpen] = useState(false);
  const [addDesigOpen, setAddDesigOpen] = useState(false);
  const [desigForm, setDesigForm] = useState({ title: '', code: '' });
  const submitDesignation = async () => {
    try {
      const created = await createDesignation.mutateAsync({
        title: desigForm.title.trim(),
        code: desigForm.code.trim(),
      });
      formik.setFieldValue('designationId', created.id);
      setAddDesigOpen(false);
      setDesigForm({ title: '', code: '' });
    } catch (err) {
      setServerError(errorMessage(err, 'Could not add designation'));
    }
  };
  const invite = useInviteEmployeeLogin();
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);
  const sendInvite = async () => {
    setInviteMsg(null);
    try {
      await invite.mutateAsync(employee!.id);
      setInviteMsg('Set-password link sent to ' + employee!.email);
    } catch (err) {
      setInviteMsg(errorMessage(err, 'Could not send the link'));
    }
  };
  const { data: departments } = useDepartments();
  const { data: designations } = useDesignations();
  const [serverError, setServerError] = useState<string | null>(null);

  // Optional, create-only: staged documents to upload after the employee exists.
  const [docCategory, setDocCategory] = useState('AADHAAR');
  const [stagedDocs, setStagedDocs] = useState<{ category: string; file: File }[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const stageDoc = (file?: File) => {
    if (file) setStagedDocs((d) => [...d, { category: docCategory, file }]);
  };

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      employeeCode: employee?.employeeCode ?? '',
      firstName: employee?.firstName ?? '',
      lastName: employee?.lastName ?? '',
      email: employee?.email ?? '',
      phone: employee?.phone ?? '',
      departmentId: employee?.departmentId ?? '',
      designationId: employee?.designationId ?? '',
      dateOfJoining: employee?.dateOfJoining ?? '',
      employmentStatus: employee?.employmentStatus ?? 'ACTIVE',
      createLogin: true,
      // Optional salary (create only).
      salPeriod: 'MONTHLY',
      salBasic: '',
      salHra: '',
      salAllowances: '',
      salVariable: '',
      salDeductions: '',
      salEffectiveFrom: '',
    },
    validationSchema: schema,
    onSubmit: async (values) => {
      setServerError(null);
      const payload: EmployeePayload = {
        employeeCode: values.employeeCode.trim(),
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim() || undefined,
        departmentId: values.departmentId || null,
        designationId: values.designationId || null,
        dateOfJoining: values.dateOfJoining || null,
        employmentStatus: values.employmentStatus,
        createLogin: values.createLogin,
      };
      try {
        if (editing) {
          await update.mutateAsync(payload);
        } else {
          const created = await create.mutateAsync(payload);
          // Optional salary: only when a basic amount was entered.
          if (Number(values.salBasic) > 0) {
            const div = values.salPeriod === 'YEARLY' ? 12 : 1;
            const monthly = (v: string | number) => Math.round((Number(v || 0) / div) * 100) / 100;
            await assignSalary.mutateAsync({
              employeeId: created.id,
              basic: monthly(values.salBasic),
              hra: monthly(values.salHra),
              allowances: monthly(values.salAllowances),
              variable: monthly(values.salVariable),
              deductions: monthly(values.salDeductions),
              effectiveFrom: values.salEffectiveFrom || new Date().toISOString().slice(0, 10),
            });
          }
          // Optional documents: upload each staged file.
          for (const d of stagedDocs) {
            await uploadDoc.mutateAsync({ employeeId: created.id, category: d.category, file: d.file });
          }
        }
        setStagedDocs([]);
        onClose();
      } catch (err) {
        setServerError(errorMessage(err, 'Save failed'));
      }
    },
  });

  const text = <K extends keyof typeof formik.values>(name: K) => ({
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
        <DialogTitle>{editing ? 'Edit employee' : 'Add employee'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <Stack direction="row" spacing={2}>
              <TextField label="Employee code" {...text('employeeCode')} disabled={editing} />
              <SearchSelect
                label="Status"
                disableClearable
                {...text('employmentStatus')}
                options={EMPLOYMENT_STATUSES.map((s) => ({ value: s, label: humanize(s) }))}
              />
            </Stack>
            <Stack direction="row" spacing={2}>
              <TextField label="First name" {...text('firstName')} />
              <TextField label="Last name" {...text('lastName')} />
            </Stack>
            <TextField label="Email" type="email" {...text('email')} />
            <Stack direction="row" spacing={2}>
              <TextField label="Phone" {...text('phone')} />
              <TextField
                label="Date of joining"
                type="date"
                InputLabelProps={{ shrink: true }}
                {...text('dateOfJoining')}
              />
            </Stack>
            <Stack direction="row" spacing={2}>
              <Stack direction="row" spacing={0.5} sx={{ flex: 1 }} alignItems="flex-start">
                <SearchSelect
                  label="Department"
                  {...text('departmentId')}
                  options={[
                    { value: '', label: '—' },
                    ...(departments ?? []).map((d) => ({ value: String(d.id), label: d.name })),
                  ]}
                />
                {canManageOrg && (
                  <Tooltip title="Add department" arrow>
                    <IconButton color="primary" sx={{ mt: 0.5 }} onClick={() => setAddDeptOpen(true)}>
                      <AddIcon />
                    </IconButton>
                  </Tooltip>
                )}
              </Stack>
              <Stack direction="row" spacing={0.5} sx={{ flex: 1 }} alignItems="flex-start">
                <SearchSelect
                  label="Designation"
                  {...text('designationId')}
                  options={[
                    { value: '', label: '—' },
                    ...(designations ?? []).map((d) => ({ value: String(d.id), label: d.title })),
                  ]}
                />
                {canManageOrg && (
                  <Tooltip title="Add designation" arrow>
                    <IconButton color="primary" sx={{ mt: 0.5 }} onClick={() => setAddDesigOpen(true)}>
                      <AddIcon />
                    </IconButton>
                  </Tooltip>
                )}
              </Stack>
            </Stack>

            {editing && employee ? (
              <>
                <Divider />
                <Box>
                  <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5 }}>
                    Login access
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {employee.hasLogin
                      ? 'This employee has a login. Resend the set-password link if they haven’t set it yet.'
                      : 'No login yet. Create one and email a set-password link.'}
                  </Typography>
                  <Box sx={{ mt: 1 }}>
                    <Button variant="outlined" size="small" disabled={invite.isPending} onClick={sendInvite}>
                      {invite.isPending
                        ? 'Sending…'
                        : employee.hasLogin
                          ? 'Resend set-password link'
                          : 'Create login & send link'}
                    </Button>
                  </Box>
                  {inviteMsg && (
                    <Alert severity="info" sx={{ mt: 1 }}>
                      {inviteMsg}
                    </Alert>
                  )}
                </Box>
                <Divider />
                <EmployeeDocuments employeeId={employee.id} />
              </>
            ) : (
              <>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formik.values.createLogin}
                      onChange={(e) => formik.setFieldValue('createLogin', e.target.checked)}
                    />
                  }
                  label={
                    <Stack>
                      <Typography variant="body2" fontWeight={600}>
                        Create login & email a set-password link
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        The employee gets an email to set their password, then can sign in.
                      </Typography>
                    </Stack>
                  }
                />

                <Divider />
                <Typography variant="subtitle2" fontWeight={700}>
                  Salary structure (optional)
                </Typography>
                <SearchSelect
                  label="Amounts are"
                  disableClearable
                  {...text('salPeriod')}
                  options={[
                    { value: 'MONTHLY', label: 'Monthly' },
                    { value: 'YEARLY', label: 'Yearly (per annum)' },
                  ]}
                />
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,1fr)' }, gap: 2 }}>
                  <TextField label="Basic" type="number" {...text('salBasic')} />
                  <TextField label="HRA" type="number" {...text('salHra')} />
                  <TextField label="Allowances" type="number" {...text('salAllowances')} />
                  <TextField label="Variable" type="number" {...text('salVariable')} />
                  <TextField label="Deductions" type="number" {...text('salDeductions')} />
                  <TextField
                    label="Effective from"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    {...text('salEffectiveFrom')}
                  />
                </Box>
                <Typography variant="caption" color="text.secondary">
                  Enter a Basic amount to assign a salary now. Leave blank to skip.
                </Typography>

                <Divider />
                <Typography variant="subtitle2" fontWeight={700}>
                  Documents (optional)
                </Typography>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <TextField
                    select
                    size="small"
                    label="Type"
                    value={docCategory}
                    onChange={(e) => setDocCategory(e.target.value)}
                    sx={{ minWidth: 180 }}
                  >
                    {DOC_CATEGORIES.map((c) => (
                      <MenuItem key={c.value} value={c.value}>
                        {c.label}
                      </MenuItem>
                    ))}
                  </TextField>
                  <input
                    ref={fileRef}
                    type="file"
                    hidden
                    onChange={(e) => {
                      stageDoc(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <Button variant="outlined" startIcon={<UploadIcon />} onClick={() => fileRef.current?.click()}>
                    Add file
                  </Button>
                </Stack>
                {stagedDocs.length > 0 && (
                  <Stack spacing={0.5}>
                    {stagedDocs.map((d, i) => (
                      <Stack key={i} direction="row" spacing={1} alignItems="center">
                        <Typography variant="body2" sx={{ flex: 1 }} noWrap>
                          {DOC_CATEGORIES.find((c) => c.value === d.category)?.label ?? d.category}: {d.file.name}
                        </Typography>
                        <Tooltip title="Remove" arrow>
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => setStagedDocs((s) => s.filter((_, idx) => idx !== i))}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    ))}
                  </Stack>
                )}
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
            {formik.isSubmitting ? 'Saving…' : editing ? 'Save changes' : 'Create'}
          </Button>
        </DialogActions>
      </form>

      <AddDepartmentDialog
        open={addDeptOpen}
        onClose={() => setAddDeptOpen(false)}
        withManager
        onCreated={(id) => formik.setFieldValue('departmentId', id)}
      />

      <Dialog open={addDesigOpen} onClose={() => setAddDesigOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Add designation</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Title"
              value={desigForm.title}
              onChange={(e) => setDesigForm((f) => ({ ...f, title: e.target.value }))}
              fullWidth
              autoFocus
            />
            <TextField
              label="Code"
              value={desigForm.code}
              onChange={(e) => setDesigForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
              placeholder="e.g. SE2"
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAddDesigOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={createDesignation.isPending || !desigForm.title.trim() || !desigForm.code.trim()}
            onClick={submitDesignation}
          >
            {createDesignation.isPending ? 'Adding…' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  );
}
