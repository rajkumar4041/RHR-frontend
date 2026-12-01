import { useState } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, Link, Stack, Typography } from '@mui/material';
import { useResetPassword } from './authApi';
import { errorMessage } from '@/lib/axios';
import { AuthShell } from './AuthShell';
import { PasswordField } from '@/components/PasswordField';

const schema = Yup.object({
  newPassword: Yup.string().min(8, 'At least 8 characters').required('Password is required'),
  confirm: Yup.string()
    .oneOf([Yup.ref('newPassword')], 'Passwords do not match')
    .required('Please confirm the password'),
});

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const reset = useResetPassword();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const formik = useFormik({
    initialValues: { newPassword: '', confirm: '' },
    validationSchema: schema,
    onSubmit: async (values) => {
      setError(null);
      try {
        await reset.mutateAsync({ token, newPassword: values.newPassword });
        setDone(true);
        setTimeout(() => navigate('/login'), 1800);
      } catch (err) {
        setError(errorMessage(err, 'Could not reset password'));
      }
    },
  });

  if (!token) {
    return (
      <AuthShell title="Invalid link" subtitle="This reset link is missing its token">
        <Stack spacing={2.5}>
          <Alert severity="error">
            This password reset link is invalid. Please request a new one.
          </Alert>
          <Link component={RouterLink} to="/forgot-password" fontWeight={600} textAlign="center">
            Request a new link
          </Link>
        </Stack>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell title="Password updated" subtitle="You can sign in with your new password">
        <Stack spacing={2.5}>
          <Alert severity="success">Your password has been reset. Redirecting to sign in…</Alert>
          <Link component={RouterLink} to="/login" fontWeight={600} textAlign="center">
            Go to sign in
          </Link>
        </Stack>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Set a new password" subtitle="Choose a strong password you don't use elsewhere">
      <Box component="form" onSubmit={formik.handleSubmit} noValidate>
        <Stack spacing={2.5}>
          {error && <Alert severity="error">{error}</Alert>}
          <PasswordField
            label="New password"
            name="newPassword"
            fullWidth
            autoComplete="new-password"
            value={formik.values.newPassword}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={Boolean(formik.touched.newPassword && formik.errors.newPassword)}
            helperText={(formik.touched.newPassword && formik.errors.newPassword) || 'At least 8 characters'}
          />
          <PasswordField
            label="Confirm new password"
            name="confirm"
            fullWidth
            autoComplete="new-password"
            value={formik.values.confirm}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={Boolean(formik.touched.confirm && formik.errors.confirm)}
            helperText={formik.touched.confirm && formik.errors.confirm}
          />
          <Button type="submit" variant="contained" size="large" disabled={formik.isSubmitting}>
            {formik.isSubmitting ? 'Updating…' : 'Reset password'}
          </Button>
          <Typography variant="body2" color="text.secondary" textAlign="center">
            <Link component={RouterLink} to="/login" fontWeight={600}>
              Back to sign in
            </Link>
          </Typography>
        </Stack>
      </Box>
    </AuthShell>
  );
}
