import { useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, Link, Stack, TextField, Typography } from '@mui/material';
import { useForgotPassword } from './authApi';
import { errorMessage } from '@/lib/axios';
import { AuthShell } from './AuthShell';

const schema = Yup.object({
  companySlug: Yup.string().trim().max(80, 'Too long'),
  email: Yup.string().email('Enter a valid email').required('Email is required'),
});

export function ForgotPasswordPage() {
  const forgot = useForgotPassword();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formik = useFormik({
    initialValues: { companySlug: '', email: '' },
    validationSchema: schema,
    onSubmit: async (values) => {
      setError(null);
      try {
        await forgot.mutateAsync({ companySlug: values.companySlug.trim() || undefined, email: values.email.trim() });
        setSent(true);
      } catch (err) {
        setError(errorMessage(err, 'Could not send reset link'));
      }
    },
  });

  if (sent) {
    return (
      <AuthShell title="Check your email" subtitle="A reset link is on its way">
        <Stack spacing={2.5}>
          <Alert severity="success">
            If an account matches those details, we've emailed a link to reset the password. The link is
            valid for 30 minutes.
          </Alert>
          <Link component={RouterLink} to="/login" fontWeight={600} textAlign="center">
            Back to sign in
          </Link>
        </Stack>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Forgot password" subtitle="We'll email you a link to set a new one">
      <Box component="form" onSubmit={formik.handleSubmit} noValidate>
        <Stack spacing={2.5}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Company"
            name="companySlug"
            placeholder="your-company"
            fullWidth
            value={formik.values.companySlug}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={Boolean(formik.touched.companySlug && formik.errors.companySlug)}
            helperText={
              (formik.touched.companySlug && formik.errors.companySlug) || 'Leave blank for platform admin'
            }
          />
          <TextField
            label="Email"
            name="email"
            type="email"
            fullWidth
            value={formik.values.email}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={Boolean(formik.touched.email && formik.errors.email)}
            helperText={formik.touched.email && formik.errors.email}
          />
          <Button type="submit" variant="contained" size="large" disabled={formik.isSubmitting}>
            {formik.isSubmitting ? 'Sending…' : 'Send reset link'}
          </Button>
          <Typography variant="body2" color="text.secondary" textAlign="center">
            Remembered it?{' '}
            <Link component={RouterLink} to="/login" fontWeight={600}>
              Back to sign in
            </Link>
          </Typography>
        </Stack>
      </Box>
    </AuthShell>
  );
}
