import { useRef, useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
  TextField,
} from '@mui/material';
import UploadIcon from '@mui/icons-material/UploadFileOutlined';
import { useCreateReferral } from './referralApi';
import type { ReferralPosition } from '@/types/recruitment';
import { errorMessage } from '@/lib/axios';

interface Props {
  open: boolean;
  position: ReferralPosition | null;
  onClose: () => void;
}

const schema = Yup.object({
  candidateName: Yup.string().trim().required('Required').max(200),
  candidateEmail: Yup.string().email('Invalid email').max(255),
  candidatePhone: Yup.string().max(30),
  relationship: Yup.string().max(160),
  yearsExperience: Yup.number().typeError('Must be a number').min(0).max(60).nullable(),
  notes: Yup.string().max(2000),
});

export function ReferralFormDialog({ open, position, onClose }: Props) {
  const create = useCreateReferral();
  const [serverError, setServerError] = useState<string | null>(null);
  const [resume, setResume] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      candidateName: '',
      candidateEmail: '',
      candidatePhone: '',
      relationship: '',
      yearsExperience: '' as number | '',
      notes: '',
    },
    validationSchema: schema,
    onSubmit: async (values) => {
      if (!position) return;
      setServerError(null);
      try {
        await create.mutateAsync({
          jobPostingId: position.jobPostingId,
          candidateName: values.candidateName.trim(),
          candidateEmail: values.candidateEmail.trim() || undefined,
          candidatePhone: values.candidatePhone.trim() || undefined,
          relationship: values.relationship.trim() || undefined,
          yearsExperience: values.yearsExperience === '' ? null : Number(values.yearsExperience),
          notes: values.notes.trim() || undefined,
          resume,
        });
        formik.resetForm();
        setResume(null);
        onClose();
      } catch (err) {
        setServerError(errorMessage(err, 'Could not submit the referral'));
      }
    },
  });

  const field = (name: keyof typeof formik.values) => ({
    name,
    value: formik.values[name],
    onChange: formik.handleChange,
    onBlur: formik.handleBlur,
    error: Boolean(formik.touched[name] && formik.errors[name]),
    helperText: (formik.touched[name] && formik.errors[name]) as string | undefined,
    fullWidth: true,
  });

  const close = () => {
    formik.resetForm();
    setResume(null);
    setServerError(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth>
      <form onSubmit={formik.handleSubmit} noValidate>
        <DialogTitle>
          Refer someone
          {position && (
            <Typography variant="body2" color="text.secondary">
              {position.title}
              {position.departmentName ? ` · ${position.departmentName}` : ''}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            <TextField label="Candidate name" {...field('candidateName')} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="Candidate email" {...field('candidateEmail')} />
              <TextField label="Candidate phone" {...field('candidatePhone')} />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="How you know them"
                placeholder="e.g. Former colleague"
                {...field('relationship')}
              />
              <TextField
                label="Experience (years)"
                type="number"
                inputProps={{ min: 0, step: 0.5 }}
                {...field('yearsExperience')}
              />
            </Stack>
            <TextField
              label="Why they're a great fit (cover letter)"
              multiline
              minRows={3}
              {...field('notes')}
            />
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Button
                variant="outlined"
                startIcon={<UploadIcon />}
                onClick={() => fileRef.current?.click()}
              >
                Attach resume
              </Button>
              <input
                ref={fileRef}
                type="file"
                hidden
                onChange={(e) => setResume(e.target.files?.[0] ?? null)}
              />
              <Typography variant="body2" color="text.secondary" noWrap>
                {resume ? resume.name : 'Optional — PDF or document'}
              </Typography>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={close} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={formik.isSubmitting || !position}>
            {formik.isSubmitting ? 'Submitting…' : 'Submit referral'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
