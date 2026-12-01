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
import { authKeys, useDisableMfa, useRegenerateRecoveryCodes } from '@/features/auth/authApi';
import { useAuthStore } from '@/stores/authStore';
import { errorMessage } from '@/lib/axios';
import { PasswordField } from '@/components/PasswordField';
import { MfaSetupDialog } from '@/features/security/MfaSetupDialog';
import { RecoveryCodes } from '@/features/security/RecoveryCodes';

const METHOD_LABEL: Record<string, string> = {
  TOTP: 'Authenticator app',
  EMAIL: 'Email code',
};

export function TwoFactorPanel() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const disable = useDisableMfa();
  const regenerate = useRegenerateRecoveryCodes();

  const refreshUser = () => qc.invalidateQueries({ queryKey: authKeys.me });

  const [setupOpen, setSetupOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<null | 'disable' | 'regenerate'>(null);
  const [promptPw, setPromptPw] = useState('');
  const [newCodes, setNewCodes] = useState<string[] | null>(null);

  const runPrompt = async () => {
    setError(null);
    try {
      if (prompt === 'disable') {
        await disable.mutateAsync(promptPw);
        setNotice('Two-factor authentication disabled.');
        refreshUser();
      } else if (prompt === 'regenerate') {
        const res = await regenerate.mutateAsync(promptPw);
        setNewCodes(res.recoveryCodes);
      }
      setPrompt(null);
      setPromptPw('');
    } catch (err) {
      setError(errorMessage(err, 'Password is incorrect'));
    }
  };

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3, maxWidth: 640 }}>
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

        {error && <Alert severity="error">{error}</Alert>}
        {notice && <Alert severity="success">{notice}</Alert>}

        {user?.mfaEnabled ? (
          <>
            <Typography variant="body2" color="text.secondary">
              Your account is protected with a second factor. You can regenerate your recovery codes
              or turn two-factor off below.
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
              Add an extra layer of security — at sign-in you'll confirm a code from an authenticator
              app or your email.
            </Typography>
            <Box>
              <Button variant="contained" onClick={() => setSetupOpen(true)}>
                Set up 2FA
              </Button>
            </Box>
          </>
        )}
      </Stack>

      <MfaSetupDialog
        open={setupOpen}
        accountEmail={user?.email ?? ''}
        onClose={() => setSetupOpen(false)}
        onEnabled={() => {
          setNotice('Two-factor authentication is now enabled.');
          refreshUser();
        }}
      />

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

      <Dialog open={newCodes !== null} onClose={() => setNewCodes(null)} fullWidth maxWidth="sm">
        <DialogTitle>Your new recovery codes</DialogTitle>
        <DialogContent>{newCodes && <RecoveryCodes codes={newCodes} accountEmail={user?.email} />}</DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => setNewCodes(null)}>
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
