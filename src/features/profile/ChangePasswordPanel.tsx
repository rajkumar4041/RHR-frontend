import { useState } from 'react';
import { Alert, Box, Button, Paper, Stack, Typography } from '@mui/material';
import { useChangePassword } from '@/features/auth/authApi';
import { errorMessage } from '@/lib/axios';
import { PasswordField } from '@/components/PasswordField';

export function ChangePasswordPanel() {
  const changePassword = useChangePassword();
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setNotice(null);
    if (pw.next.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (pw.next !== pw.confirm) {
      setError('New password and confirmation do not match.');
      return;
    }
    try {
      await changePassword.mutateAsync({ currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: '', next: '', confirm: '' });
      setNotice('Password changed. Other sessions have been signed out.');
    } catch (err) {
      setError(errorMessage(err, 'Could not change password'));
    }
  };

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3, maxWidth: 520 }}>
      <Stack spacing={2}>
        <Typography variant="h6">Change password</Typography>
        {error && <Alert severity="error">{error}</Alert>}
        {notice && <Alert severity="success">{notice}</Alert>}
        <PasswordField
          label="Current password"
          value={pw.current}
          onChange={(e) => setPw((s) => ({ ...s, current: e.target.value }))}
          fullWidth
          autoComplete="current-password"
        />
        <PasswordField
          label="New password"
          value={pw.next}
          onChange={(e) => setPw((s) => ({ ...s, next: e.target.value }))}
          fullWidth
          autoComplete="new-password"
          helperText="At least 8 characters"
        />
        <PasswordField
          label="Confirm new password"
          value={pw.confirm}
          onChange={(e) => setPw((s) => ({ ...s, confirm: e.target.value }))}
          fullWidth
          autoComplete="new-password"
        />
        <Box>
          <Button
            variant="contained"
            disabled={changePassword.isPending || !pw.current || !pw.next || !pw.confirm}
            onClick={submit}
          >
            {changePassword.isPending ? 'Updating…' : 'Update password'}
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
}
