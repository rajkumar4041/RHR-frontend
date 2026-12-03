import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/EditOutlined';
import { useAuthStore } from '@/stores/authStore';
import { useHasAnyRole } from '@/features/auth/useRoles';
import { useUpdateProfile } from '@/features/auth/authApi';
import { errorMessage } from '@/lib/axios';
import { TwoFactorPanel } from './TwoFactorPanel';
import { ChangePasswordPanel } from './ChangePasswordPanel';
import { ConfigurationPanel } from './ConfigurationPanel';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <Stack spacing={0.25}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body1">{value || '—'}</Typography>
    </Stack>
  );
}

function EditProfileDialog({
  open,
  firstName,
  lastName,
  email,
  onClose,
}: {
  open: boolean;
  firstName: string;
  lastName: string;
  email: string;
  onClose: () => void;
}) {
  const update = useUpdateProfile();
  const [first, setFirst] = useState(firstName);
  const [last, setLast] = useState(lastName);
  const [mail, setMail] = useState(email);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFirst(firstName);
      setLast(lastName);
      setMail(email);
      setError(null);
    }
  }, [open, firstName, lastName, email]);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.trim());
  const canSave = Boolean(first.trim() && last.trim() && emailValid);

  const submit = async () => {
    setError(null);
    try {
      await update.mutateAsync({
        firstName: first.trim(),
        lastName: last.trim(),
        email: mail.trim(),
      });
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not update profile'));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Edit profile</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="First name" value={first} onChange={(e) => setFirst(e.target.value)} fullWidth autoFocus />
          <TextField label="Last name" value={last} onChange={(e) => setLast(e.target.value)} fullWidth />
          <TextField
            label="Email"
            type="email"
            value={mail}
            onChange={(e) => setMail(e.target.value)}
            error={Boolean(mail.trim()) && !emailValid}
            helperText={
              Boolean(mail.trim()) && !emailValid
                ? 'Enter a valid email'
                : 'You sign in with this email.'
            }
            fullWidth
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button variant="contained" disabled={update.isPending || !canSave} onClick={submit}>
          {update.isPending ? 'Saving…' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function AboutPanel() {
  const user = useAuthStore((s) => s.user);
  const [editOpen, setEditOpen] = useState(false);
  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase();
  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3, maxWidth: 640 }}>
      <Stack spacing={3}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Avatar sx={{ width: 64, height: 64, bgcolor: 'primary.main', fontSize: 24 }}>{initials}</Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6">
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {user?.email}
            </Typography>
          </Box>
          <Button size="small" startIcon={<EditIcon />} onClick={() => setEditOpen(true)}>
            Edit
          </Button>
        </Stack>
        <Divider />
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5 }}>
          <Field label="First name" value={user?.firstName ?? ''} />
          <Field label="Last name" value={user?.lastName ?? ''} />
          <Field label="Email" value={user?.email ?? ''} />
          <Field label="Two-factor" value={user?.mfaEnabled ? 'Enabled' : 'Disabled'} />
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">
            Roles
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
            {(user?.roles ?? []).map((r) => (
              <Chip key={r} size="small" label={r} variant="outlined" />
            ))}
          </Stack>
        </Box>
      </Stack>

      <EditProfileDialog
        open={editOpen}
        firstName={user?.firstName ?? ''}
        lastName={user?.lastName ?? ''}
        email={user?.email ?? ''}
        onClose={() => setEditOpen(false)}
      />
    </Paper>
  );
}

export function ProfilePage() {
  const hasAnyRole = useHasAnyRole();
  // Company configuration is only for admins / HR managers.
  const canConfigure = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER');
  const tabs = ['About', 'Two-factor', 'Change password', ...(canConfigure ? ['Configuration'] : [])];
  const [tab, setTab] = useState(0);
  const [searchParams] = useSearchParams();

  // Deep-link support, e.g. /profile?tab=configuration.
  useEffect(() => {
    const requested = searchParams.get('tab');
    if (!requested) return;
    const idx = tabs.findIndex((t) => t.toLowerCase().replace(/[^a-z]/g, '') === requested.toLowerCase());
    if (idx >= 0) setTab(idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const active = tabs[tab] ?? 'About';

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Profile</Typography>
        <Typography color="text.secondary">Your account, security and company configuration</Typography>
      </Box>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        {tabs.map((t) => (
          <Tab key={t} label={t} />
        ))}
      </Tabs>

      <Box>
        {active === 'About' && <AboutPanel />}
        {active === 'Two-factor' && <TwoFactorPanel />}
        {active === 'Change password' && <ChangePasswordPanel />}
        {active === 'Configuration' && <ConfigurationPanel />}
      </Box>
    </Stack>
  );
}
