import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  authKeys,
  useChangePassword,
  useDisableMfa,
  useRegenerateRecoveryCodes,
} from '@/features/auth/authApi';
import { useAuthStore } from '@/stores/authStore';
import { errorMessage } from '@/lib/axios';
import { PasswordField } from '@/components/PasswordField';
import { MfaSetupDialog } from './MfaSetupDialog';
import { RecoveryCodes } from './RecoveryCodes';

const METHOD_LABEL: Record<string, string> = {
  TOTP: 'Authenticator app',
  EMAIL: 'Email code',
};

export function SecurityPage() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const changePassword = useChangePassword();
  const disable = useDisableMfa();
  const regenerate = useRegenerateRecoveryCodes();

  const refreshUser = () => qc.invalidateQueries({ queryKey: authKeys.me });

  // --- change password ---
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwNotice, setPwNotice] = useState<string | null>(null);

  const submitPassword = async () => {
    setPwError(null);
    setPwNotice(null);
    if (pw.next.length < 8) {
      setPwError('New password must be at least 8 characters.');
      return;
    }
    if (pw.next !== pw.confirm) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    try {
      await changePassword.mutateAsync({ currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: '', next: '', confirm: '' });
      setPwNotice('Password changed. Other sessions have been signed out.');
    } catch (err) {
      setPwError(errorMessage(err, 'Could not change password'));
    }
  };

  // --- 2FA ---
  const [setupOpen, setSetupOpen] = useState(false);
  const [mfaNotice, setMfaNotice] = useState<string | null>(null);
  const [mfaError, setMfaError] = useState<string | null>(null);
  // Password-prompt dialog, reused for disable + regenerate.
  const [prompt, setPrompt] = useState<null | 'disable' | 'regenerate'>(null);
  const [promptPw, setPromptPw] = useState('');
  const [newCodes, setNewCodes] = useState<string[] | null>(null);

  const runPrompt = async () => {
    setMfaError(null);
    try {
      if (prompt === 'disable') {
        await disable.mutateAsync(promptPw);
        setMfaNotice('Two-factor authentication disabled.');
        refreshUser();
      } else if (prompt === 'regenerate') {
        const res = await regenerate.mutateAsync(promptPw);
        setNewCodes(res.recoveryCodes);
      }
      setPrompt(null);
      setPromptPw('');
    } catch (err) {
      setMfaError(errorMessage(err, 'Password is incorrect'));
    }
  };

  return (
    <Stack spacing={3} sx={{ maxWidth: 680 }}>
      <Box>
        <Typography variant="h4">Security</Typography>
        <Typography color="text.secondary">Manage your password and two-factor authentication</Typography>
      </Box>

      {/* Change password */}
      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h6">Change password</Typography>
          {pwError && <Alert severity="error">{pwError}</Alert>}
          {pwNotice && <Alert severity="success">{pwNotice}</Alert>}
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
              onClick={submitPassword}
            >
              {changePassword.isPending ? 'Updating…' : 'Update password'}
            </Button>
          </Box>
        </Stack>
      </Paper>

      {/* Two-factor authentication */}
      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3 }}>
        <Stack spacing={2}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Typography variant="h6">Two-factor authentication</Typography>
            <Chip
              size="small"
              label={user?.mfaEnabled ? 'Enabled' : 'Disabled'}
              color={user?.mfaEnabled ? 'success' : 'default'}
              variant="outlined"
            />
            {user?.mfaEnabled && user?.mfaMethod && (
              <Chip size="small" label={METHOD_LABEL[user.mfaMethod] ?? user.mfaMethod} variant="outlined" />
            )}
          </Stack>

          {mfaError && <Alert severity="error">{mfaError}</Alert>}
          {mfaNotice && <Alert severity="success">{mfaNotice}</Alert>}

          {user?.mfaEnabled ? (
            <>
              <Typography variant="body2" color="text.secondary">
                Your account is protected with a second factor. You can regenerate your recovery
                codes or turn two-factor off below.
              </Typography>
              <Stack direction="row" spacing={1.5}>
                <Button variant="outlined" onClick={() => setPrompt('regenerate')}>
                  Regenerate recovery codes
                </Button>
                <Button color="error" variant="outlined" onClick={() => setPrompt('disable')}>
                  Disable 2FA
                </Button>
              </Stack>
            </>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary">
                Add an extra layer of security — at sign-in you'll confirm a code from an
                authenticator app or your email.
              </Typography>
              <Box>
                <Button variant="contained" onClick={() => setSetupOpen(true)}>
                  Set up 2FA
                </Button>
              </Box>
            </>
          )}
        </Stack>
      </Paper>

      <MfaSetupDialog
        open={setupOpen}
        accountEmail={user?.email ?? ''}
        onClose={() => setSetupOpen(false)}
        onEnabled={() => {
          setMfaNotice('Two-factor authentication is now enabled.');
          refreshUser();
        }}
      />

      {/* Password prompt for disable / regenerate */}
      <Dialog open={prompt !== null} onClose={() => setPrompt(null)} fullWidth maxWidth="xs">
        <DialogTitle>{prompt === 'disable' ? 'Disable two-factor' : 'Regenerate recovery codes'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              {prompt === 'disable'
                ? 'Enter your password to turn off two-factor authentication.'
                : 'Enter your password. Your old recovery codes will stop working.'}
            </Typography>
            <PasswordField
              label="Password"
              value={promptPw}
              onChange={(e) => setPromptPw(e.target.value)}
              fullWidth
              autoFocus
              autoComplete="current-password"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPrompt(null)}>Cancel</Button>
          <Button
            variant="contained"
            color={prompt === 'disable' ? 'error' : 'primary'}
            disabled={!promptPw || disable.isPending || regenerate.isPending}
            onClick={runPrompt}
          >
            {prompt === 'disable' ? 'Disable' : 'Regenerate'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Freshly regenerated recovery codes */}
      <Dialog open={newCodes !== null} onClose={() => setNewCodes(null)} fullWidth maxWidth="sm">
        <DialogTitle>Your new recovery codes</DialogTitle>
        <DialogContent>
          {newCodes && <RecoveryCodes codes={newCodes} accountEmail={user?.email} />}
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => setNewCodes(null)}>
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
