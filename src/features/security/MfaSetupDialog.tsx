import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from '@mui/material';
import KeyIcon from '@mui/icons-material/VpnKeyOutlined';
import MailIcon from '@mui/icons-material/MailOutlineOutlined';
import { QRCodeCanvas } from 'qrcode.react';
import { useMfaSetup, useEnableMfa } from '@/features/auth/authApi';
import { errorMessage } from '@/lib/axios';
import { PasswordField } from '@/components/PasswordField';
import { RecoveryCodes } from './RecoveryCodes';
import type { MfaMethod, MfaSetup } from '@/types/api';

const STEPS = ['Method', 'Confirm password', 'Verify', 'Recovery codes'];

function MethodCard({
  selected,
  onClick,
  icon,
  title,
  desc,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <Box
      role="button"
      onClick={onClick}
      sx={{
        flex: 1,
        p: 2.5,
        border: '2px solid',
        borderColor: selected ? 'primary.main' : 'divider',
        borderRadius: 2,
        cursor: 'pointer',
        bgcolor: selected ? 'action.hover' : 'transparent',
        transition: 'border-color 120ms',
      }}
    >
      <Stack spacing={1} alignItems="flex-start">
        {icon}
        <Typography fontWeight={700}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">
          {desc}
        </Typography>
      </Stack>
    </Box>
  );
}

export function MfaSetupDialog({
  open,
  accountEmail,
  onClose,
  onEnabled,
}: {
  open: boolean;
  accountEmail: string;
  onClose: () => void;
  onEnabled: () => void;
}) {
  const setup = useMfaSetup();
  const enable = useEnableMfa();

  const [step, setStep] = useState(0);
  const [method, setMethod] = useState<MfaMethod>('TOTP');
  const [password, setPassword] = useState('');
  const [setupData, setSetupData] = useState<MfaSetup | null>(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setStep(0);
    setMethod('TOTP');
    setPassword('');
    setSetupData(null);
    setCode('');
    setCodes([]);
    setError(null);
  };

  const close = () => {
    reset();
    onClose();
  };

  const confirmPassword = async () => {
    setError(null);
    try {
      const data = await setup.mutateAsync({ method, password });
      setSetupData(data);
      setStep(2);
    } catch (err) {
      setError(errorMessage(err, 'Could not start setup'));
    }
  };

  const verify = async () => {
    setError(null);
    try {
      const result = await enable.mutateAsync(code.trim());
      setCodes(result.recoveryCodes);
      setStep(3);
    } catch (err) {
      setError(errorMessage(err, 'Invalid code'));
    }
  };

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="sm">
      <DialogTitle>Set up two-factor authentication</DialogTitle>
      <DialogContent>
        <Stepper activeStep={step} sx={{ mb: 3, mt: 1 }}>
          {STEPS.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {step === 0 && (
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Choose how you'll receive your second-factor code.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <MethodCard
                selected={method === 'TOTP'}
                onClick={() => setMethod('TOTP')}
                icon={<KeyIcon color={method === 'TOTP' ? 'primary' : 'inherit'} />}
                title="Authenticator app"
                desc="Scan a QR code with Google Authenticator, Authy, 1Password, etc."
              />
              <MethodCard
                selected={method === 'EMAIL'}
                onClick={() => setMethod('EMAIL')}
                icon={<MailIcon color={method === 'EMAIL' ? 'primary' : 'inherit'} />}
                title="Email"
                desc="Get a one-time code emailed to you each time you sign in."
              />
            </Stack>
          </Stack>
        )}

        {step === 1 && (
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Confirm your password to continue.
            </Typography>
            <PasswordField
              label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              fullWidth
              autoFocus
              autoComplete="current-password"
            />
          </Stack>
        )}

        {step === 2 && setupData && (
          <Stack spacing={2} alignItems="stretch">
            {method === 'TOTP' ? (
              <>
                <Typography variant="body2" color="text.secondary">
                  Scan this QR code in your authenticator app, then enter the 6-digit code it shows.
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}>
                  {setupData.otpAuthUri && (
                    <Box sx={{ p: 2, bgcolor: '#fff', borderRadius: 1 }}>
                      <QRCodeCanvas value={setupData.otpAuthUri} size={176} />
                    </Box>
                  )}
                </Box>
                <TextField
                  label="Can't scan? Enter this key manually"
                  value={setupData.secret ?? ''}
                  InputProps={{ readOnly: true }}
                  size="small"
                />
              </>
            ) : (
              <Typography variant="body2" color="text.secondary">
                We emailed a 6-digit code to <strong>{accountEmail}</strong>. Enter it below.
              </Typography>
            )}
            <TextField
              label="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputProps={{ inputMode: 'numeric', maxLength: 6 }}
              autoFocus={method === 'EMAIL'}
            />
          </Stack>
        )}

        {step === 3 && <RecoveryCodes codes={codes} accountEmail={accountEmail} />}
      </DialogContent>
      <DialogActions>
        {step === 3 ? (
          <Button
            variant="contained"
            onClick={() => {
              onEnabled();
              close();
            }}
          >
            I've saved my codes
          </Button>
        ) : (
          <>
            <Button onClick={close}>Cancel</Button>
            {step === 0 && (
              <Button variant="contained" onClick={() => setStep(1)}>
                Continue
              </Button>
            )}
            {step === 1 && (
              <Button variant="contained" disabled={!password || setup.isPending} onClick={confirmPassword}>
                {setup.isPending ? 'Checking…' : 'Continue'}
              </Button>
            )}
            {step === 2 && (
              <Button variant="contained" disabled={code.trim().length < 6 || enable.isPending} onClick={verify}>
                {enable.isPending ? 'Verifying…' : 'Enable'}
              </Button>
            )}
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}
