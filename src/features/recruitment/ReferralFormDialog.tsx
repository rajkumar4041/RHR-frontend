import { useRef, useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
  TextField,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import UploadIcon from '@mui/icons-material/UploadFileOutlined';
import { useCreateReferral, useUpdateReferral } from './referralApi';
import type { Referral, ReferralPosition } from '@/types/recruitment';
import { errorMessage } from '@/lib/axios';

interface Props {
  open: boolean;
  /** Set when referring for a specific open position (create mode). */
  position?: ReferralPosition | null;
  /** Set to edit an existing referral instead of creating one. */
  referral?: Referral | null;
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

export function ReferralFormDialog({ open, position, referral, onClose }: Props) {
  const editing = Boolean(referral);
  const create = useCreateReferral();
  const update = useUpdateReferral(referral?.id ?? '');
  const [serverError, setServerError] = useState<string | null>(null);
  const [resume, setResume] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const headerTitle = editing ? referral?.jobTitle : position?.title;
  const headerDept = editing ? referral?.departmentName : position?.departmentName;

  // The full description the recruiter added, shown so the referrer knows the role.
  const positionSections = position
    ? [
        { label: 'Overview', value: position.description },
        { label: 'Must have the following skills', value: position.mustHaveSkills },
        { label: 'Good to know', value: position.goodToKnow },
        { label: 'Preferred candidate / plus points', value: position.preferredCandidate },
      ].filter((s) => s.value && s.value.trim())
    : [];

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      candidateName: referral?.candidateName ?? '',
      candidateEmail: referral?.candidateEmail ?? '',
      candidatePhone: referral?.candidatePhone ?? '',
      relationship: referral?.relationship ?? '',
      yearsExperience: (referral?.yearsExperience ?? '') as number | '',
      notes: referral?.notes ?? '',
    },
    validationSchema: schema,
    onSubmit: async (values) => {
      if (!editing && !position) return;
      setServerError(null);
      const details = {
        candidateName: values.candidateName.trim(),
        candidateEmail: values.candidateEmail.trim() || undefined,
        candidatePhone: values.candidatePhone.trim() || undefined,
        relationship: values.relationship.trim() || undefined,
        yearsExperience: values.yearsExperience === '' ? null : Number(values.yearsExperience),
        notes: values.notes.trim() || undefined,
        resume,
      };
      try {
        if (editing) {
          await update.mutateAsync(details);
        } else {
          await create.mutateAsync({ jobPostingId: position!.jobPostingId, ...details });
        }
        formik.resetForm();
        setResume(null);
        onClose();
      } catch (err) {
        setServerError(errorMessage(err, editing ? 'Could not update the referral' : 'Could not submit the referral'));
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
          {editing ? 'Edit referral' : 'Refer someone'}
          {headerTitle && (
            <Typography variant="body2" color="text.secondary">
              {headerTitle}
              {headerDept ? ` · ${headerDept}` : ''}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {serverError && <Alert severity="error">{serverError}</Alert>}

            {positionSections.length > 0 && (
              <Accordion
                disableGutters
                defaultExpanded
                elevation={0}
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, '&:before': { display: 'none' } }}
              >
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="subtitle2" fontWeight={700}>
                    Position details
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Stack spacing={1.5}>
                    {positionSections.map((s) => (
                      <Box key={s.label}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700}>
                          {s.label}
                        </Typography>
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                          {s.value}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                </AccordionDetails>
              </Accordion>
            )}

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
                {editing && referral?.hasResume ? 'Replace resume' : 'Attach resume'}
              </Button>
              <input
                ref={fileRef}
                type="file"
                hidden
                onChange={(e) => setResume(e.target.files?.[0] ?? null)}
              />
              <Typography variant="body2" color="text.secondary" noWrap>
                {resume
                  ? resume.name
                  : editing && referral?.hasResume
                    ? `Current: ${referral.resumeName ?? 'resume'}`
                    : 'Optional — PDF or document'}
              </Typography>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={close} color="inherit">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={formik.isSubmitting || (!editing && !position)}
          >
            {formik.isSubmitting ? 'Saving…' : editing ? 'Save changes' : 'Submit referral'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
