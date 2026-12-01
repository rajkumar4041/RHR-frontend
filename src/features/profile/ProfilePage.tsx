import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Avatar,
  Box,
  Chip,
  Divider,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { useAuthStore } from '@/stores/authStore';
import { useHasAnyRole } from '@/features/auth/useRoles';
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

function AboutPanel() {
  const user = useAuthStore((s) => s.user);
  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase();
  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3, maxWidth: 640 }}>
      <Stack spacing={3}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Avatar sx={{ width: 64, height: 64, bgcolor: 'primary.main', fontSize: 24 }}>{initials}</Avatar>
          <Box>
            <Typography variant="h6">
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {user?.email}
            </Typography>
          </Box>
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
