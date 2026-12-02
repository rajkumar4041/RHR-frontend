import { useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  Alert,
  AlertTitle,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActiveOutlined';
import AddIcon from '@mui/icons-material/Add';
import { useNavigate } from 'react-router-dom';
import { useCreateJobPosting, useUpdateJobPosting } from './recruitmentApi';
import { useDepartments, useCreateDepartment } from '@/features/employees/employeeApi';
import { useCompanySettings, useSetReferralNotifications } from '@/features/settings/settingsApi';
import { useHasAnyRole } from '@/features/auth/useRoles';
import { SearchSelect } from '@/components/SearchSelect';
import type { JobPosting, JobPostingPayload } from '@/types/recruitment';
import { errorMessage } from '@/lib/axios';

interface Props {
  open: boolean;
  onClose: () => void;
  /** When set, the dialog edits this posting instead of creating a new one. */
  job?: JobPosting | null;
}

const schema = Yup.object({
  title: Yup.string().trim().required('Required').max(200),
  description: Yup.string().max(2000),
  mustHaveSkills: Yup.string().max(2000),
  goodToKnow: Yup.string().max(2000),
  preferredCandidate: Yup.string().max(2000),
  openings: Yup.number().typeError('Must be a number').integer().min(1, 'At least 1').required('Required'),
});

export function JobPostingFormDialog({ open, onClose, job }: Props) {
  const editing = Boolean(job);
  const create = useCreateJobPosting();
  const update = useUpdateJobPosting(job?.id ?? '');
  const departments = useDepartments();
  const createDepartment = useCreateDepartment();
  const settings = useCompanySettings();
  const setNotifications = useSetReferralNotifications();
  const hasAnyRole = useHasAnyRole();
  const navigate = useNavigate();

  const canManageNotifications = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER', 'RECRUITER');
  const canOpenConfiguration = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER');
  const notificationsEnabled = settings.data?.referralNotificationsEnabled ?? false;

  const [serverError, setServerError] = useState<string | null>(null);
  // After posting with notifications off, we show a one-time hint instead of closing.
  const [postedHint, setPostedHint] = useState(false);
  const [justEnabled, setJustEnabled] = useState(false);

  // Inline "add department" within the department picker.
  const [addDeptOpen, setAddDeptOpen] = useState(false);
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptError, setDeptError] = useState<string | null>(null);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      title: job?.title ?? '',
      departmentId: job?.departmentId ?? '',
      description: job?.description ?? '',
      mustHaveSkills: job?.mustHaveSkills ?? '',
      goodToKnow: job?.goodToKnow ?? '',
      preferredCandidate: job?.preferredCandidate ?? '',
      openings: job?.openings ?? 1,
    },
    validationSchema: schema,
    onSubmit: async (values) => {
      setServerError(null);
      const payload: JobPostingPayload = {
        title: values.title.trim(),
        departmentId: values.departmentId || null,
        description: values.description.trim() || null,
        mustHaveSkills: values.mustHaveSkills.trim() || null,
        goodToKnow: values.goodToKnow.trim() || null,
        preferredCandidate: values.preferredCandidate.trim() || null,
        openings: Number(values.openings),
      };
      try {
        if (editing) {
          await update.mutateAsync(payload);
          onClose();
          return;
        }
        await create.mutateAsync(payload);
        formik.resetForm();
        if (notificationsEnabled) {
          onClose();
        } else {
          setPostedHint(true);
        }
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

  const close = () => {
    setPostedHint(false);
    setJustEnabled(false);
    setServerError(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth>
      {postedHint ? (
        <>
          <DialogTitle>Job posted</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Alert severity="success">Your job posting is live.</Alert>
              {justEnabled ? (
                <Alert severity="info" icon={<NotificationsActiveIcon />}>
                  New-opening notifications are now on. From now on, posting a job will notify every
                  employee so they can refer candidates.
                </Alert>
              ) : canManageNotifications ? (
                <Alert severity="info" icon={<NotificationsActiveIcon />}>
                  <AlertTitle>Employees weren't notified</AlertTitle>
                  You can send a notification to all employees about new openings by enabling this
                  option. You can also manage it later in <strong>Profile → Configuration</strong>.
                </Alert>
              ) : (
                <Alert severity="info" icon={<NotificationsActiveIcon />}>
                  <AlertTitle>Employees weren't notified</AlertTitle>
                  Notifying all employees about new openings is turned off. Ask a{' '}
                  <strong>Company Admin, HR Manager or Recruiter</strong> to enable it in{' '}
                  <strong>Profile → Configuration</strong>.
                </Alert>
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            {canManageNotifications && !justEnabled && (
              <>
                {canOpenConfiguration && (
                  <Button
                    onClick={() => {
                      close();
                      navigate('/profile?tab=configuration');
                    }}
                    color="inherit"
                  >
                    Open configuration
                  </Button>
                )}
                <Button
                  variant="contained"
                  startIcon={<NotificationsActiveIcon />}
                  disabled={setNotifications.isPending}
                  onClick={async () => {
                    await setNotifications.mutateAsync(true);
                    setJustEnabled(true);
                  }}
                >
                  {setNotifications.isPending ? 'Enabling…' : 'Enable notifications'}
                </Button>
              </>
            )}
            {(justEnabled || !canManageNotifications) && (
              <Button variant="contained" onClick={close}>
                Done
              </Button>
            )}
          </DialogActions>
        </>
      ) : (
        <form onSubmit={formik.handleSubmit} noValidate>
          <DialogTitle>{editing ? 'Edit job posting' : 'Post a job'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2.5} sx={{ mt: 1 }}>
              {serverError && <Alert severity="error">{serverError}</Alert>}
              <TextField label="Title" {...text('title')} />
              <Stack direction="row" spacing={1} alignItems="flex-start">
                <SearchSelect
                  {...text('departmentId')}
                  label="Department"
                  options={[
                    { value: '', label: 'No specific department' },
                    ...(departments.data ?? []).map((d) => ({ value: d.id, label: d.name })),
                  ]}
                />
                <Tooltip title="Add department" arrow>
                  <IconButton
                    color="primary"
                    sx={{ mt: 0.5 }}
                    onClick={() => {
                      setDeptName('');
                      setDeptCode('');
                      setDeptError(null);
                      setAddDeptOpen(true);
                    }}
                  >
                    <AddIcon />
                  </IconButton>
                </Tooltip>
              </Stack>
              <TextField label="Overview" multiline minRows={2} {...text('description')} />
              <TextField
                label="Must have the following skills"
                placeholder="One per line"
                multiline
                minRows={2}
                {...text('mustHaveSkills')}
              />
              <TextField
                label="Good to know"
                placeholder="One per line"
                multiline
                minRows={2}
                {...text('goodToKnow')}
              />
              <TextField
                label="Preferred candidate / plus points"
                multiline
                minRows={2}
                {...text('preferredCandidate')}
              />
              <TextField label="Openings" type="number" inputProps={{ min: 1 }} {...text('openings')} />
              {!editing && !notificationsEnabled && (
                <Typography variant="caption" color="text.secondary">
                  New-opening notifications are off — employees won't be alerted about this posting.
                </Typography>
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={close} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
              {formik.isSubmitting ? 'Saving…' : editing ? 'Save changes' : 'Post job'}
            </Button>
          </DialogActions>
        </form>
      )}

      {/* Inline create-department dialog */}
      <Dialog open={addDeptOpen} onClose={() => setAddDeptOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Add department</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {deptError && <Alert severity="error">{deptError}</Alert>}
            <TextField
              label="Name"
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              fullWidth
              autoFocus
            />
            <TextField
              label="Code"
              value={deptCode}
              onChange={(e) => setDeptCode(e.target.value.toUpperCase())}
              placeholder="e.g. ENG"
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAddDeptOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={createDepartment.isPending || !deptName.trim() || !deptCode.trim()}
            onClick={async () => {
              setDeptError(null);
              try {
                const created = await createDepartment.mutateAsync({
                  name: deptName.trim(),
                  code: deptCode.trim(),
                });
                formik.setFieldValue('departmentId', created.id);
                setAddDeptOpen(false);
              } catch (err) {
                setDeptError(errorMessage(err, 'Could not create department'));
              }
            }}
          >
            {createDepartment.isPending ? 'Adding…' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  );
}
