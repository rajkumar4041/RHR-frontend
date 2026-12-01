import { useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import UploadIcon from '@mui/icons-material/UploadFileOutlined';
import { useCompanySettings, useUpdateCompanySettings } from '@/features/settings/settingsApi';
import {
  useBranding,
  useUpdateBrandingMeta,
  useUploadBrandingImage,
  useClearBrandingImage,
  brandingImageUrl,
  type BrandingKind,
} from '@/features/branding/brandingApi';
import { useHasAnyRole } from '@/features/auth/useRoles';
import { useAuthStore } from '@/stores/authStore';
import { errorMessage } from '@/lib/axios';

function ImageUploader({
  label,
  kind,
  hasImage,
  slug,
  canEdit,
}: {
  label: string;
  kind: BrandingKind;
  hasImage: boolean;
  slug: string | null;
  canEdit: boolean;
}) {
  const upload = useUploadBrandingImage();
  const clear = useClearBrandingImage();
  const inputRef = useRef<HTMLInputElement>(null);
  // Bumped after each upload/remove so the <img> URL changes and the browser
  // fetches the new image instead of a cached one.
  const [version, setVersion] = useState(0);
  const bump = () => setVersion(Date.now());

  return (
    <Stack direction="row" spacing={2} alignItems="center">
      <Box
        sx={{
          width: 96,
          height: 56,
          border: '1px dashed',
          borderColor: 'divider',
          borderRadius: 1,
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden',
          bgcolor: 'background.default',
        }}
      >
        {hasImage && slug ? (
          <Box
            component="img"
            src={brandingImageUrl(slug, kind, version)}
            alt={label}
            sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
          />
        ) : (
          <Typography variant="caption" color="text.secondary">
            None
          </Typography>
        )}
      </Box>
      <Box sx={{ flex: 1 }}>
        <Typography variant="body2" fontWeight={600}>
          {label}
        </Typography>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/svg+xml,image/webp,image/x-icon"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload.mutate({ kind, file }, { onSuccess: bump });
            e.target.value = '';
          }}
        />
        {canEdit && (
          <Stack direction="row" spacing={1} sx={{ mt: 0.5 }}>
            <Button
              size="small"
              startIcon={<UploadIcon />}
              disabled={upload.isPending}
              onClick={() => inputRef.current?.click()}
            >
              Upload
            </Button>
            {hasImage && (
              <Button
                size="small"
                color="error"
                disabled={clear.isPending}
                onClick={() => clear.mutate(kind, { onSuccess: bump })}
              >
                Remove
              </Button>
            )}
          </Stack>
        )}
      </Box>
    </Stack>
  );
}

export function ConfigurationPanel() {
  const hasAnyRole = useHasAnyRole();
  const canEdit = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER');
  const slug = useAuthStore((s) => s.user?.companySlug ?? null);

  const { data: settings, isLoading } = useCompanySettings();
  const updateSettings = useUpdateCompanySettings();
  const { data: branding } = useBranding();
  const updateMeta = useUpdateBrandingMeta();

  const [error, setError] = useState<string | null>(null);

  const saveSettings = async (patch: Partial<NonNullable<typeof settings>>) => {
    if (!settings) return;
    setError(null);
    try {
      await updateSettings.mutateAsync({ ...settings, ...patch });
    } catch (err) {
      setError(errorMessage(err, 'Could not update settings'));
    }
  };

  const mode = branding?.loginBgMode ?? 'DEFAULT';

  return (
    <Stack spacing={2.5} sx={{ maxWidth: 680 }}>
      {error && <Alert severity="error">{error}</Alert>}

      {/* Payroll */}
      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h6">Payroll</Typography>
          {!canEdit && (
            <Typography variant="body2" color="text.secondary">
              Only a company admin or HR manager can change these.
            </Typography>
          )}
          <Divider />
          {isLoading || !settings ? (
            <CircularProgress size={22} />
          ) : (
            <>
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.payslipEmailsEnabled}
                    disabled={!canEdit || updateSettings.isPending}
                    onChange={(e) => saveSettings({ payslipEmailsEnabled: e.target.checked })}
                  />
                }
                label={
                  <Stack>
                    <Typography variant="body2" fontWeight={600}>
                      Email payslips to employees
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Each employee is emailed their payslip PDF once it's marked paid.
                    </Typography>
                  </Stack>
                }
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.autosendEnabled}
                    disabled={!canEdit || !settings.payslipEmailsEnabled || updateSettings.isPending}
                    onChange={(e) =>
                      saveSettings({ autosendEnabled: e.target.checked, autosendDay: settings.autosendDay ?? 1 })
                    }
                  />
                }
                label={
                  <Stack>
                    <Typography variant="body2" fontWeight={600}>
                      Auto-send on a date each month
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Automatically email that month's paid payslips on the chosen day.
                    </Typography>
                  </Stack>
                }
              />
              {settings.autosendEnabled && (
                <TextField
                  select
                  size="small"
                  label="Send on day"
                  value={settings.autosendDay ?? 1}
                  disabled={!canEdit}
                  onChange={(e) => saveSettings({ autosendDay: Number(e.target.value) })}
                  sx={{ maxWidth: 160 }}
                >
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                    <MenuItem key={d} value={d}>
                      Day {d}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            </>
          )}
        </Stack>
      </Paper>

      {/* Branding */}
      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3 }}>
        <Stack spacing={2.5}>
          <Typography variant="h6">Branding</Typography>
          <Typography variant="body2" color="text.secondary">
            Your logo and favicon appear across the app; the login background shows on your company
            login page ({slug ? `${slug}.…` : 'your-slug'}).
          </Typography>
          <Divider />

          <ImageUploader label="Company logo" kind="logo" hasImage={!!branding?.hasLogo} slug={slug} canEdit={canEdit} />
          <ImageUploader label="Favicon" kind="favicon" hasImage={!!branding?.hasFavicon} slug={slug} canEdit={canEdit} />
          <ImageUploader label="Login background image" kind="login-bg" hasImage={!!branding?.hasLoginBgImage} slug={slug} canEdit={canEdit} />

          <Divider />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
            <TextField
              select
              size="small"
              label="Login background"
              value={mode}
              disabled={!canEdit}
              onChange={(e) =>
                updateMeta.mutate({ loginBgMode: e.target.value, loginBgColor: branding?.loginBgColor })
              }
              sx={{ minWidth: 200 }}
            >
              <MenuItem value="DEFAULT">Default (RHR)</MenuItem>
              <MenuItem value="IMAGE">Uploaded image</MenuItem>
              <MenuItem value="COLOR">Solid colour</MenuItem>
            </TextField>
            {mode === 'COLOR' && (
              <TextField
                type="color"
                size="small"
                label="Colour"
                value={branding?.loginBgColor ?? '#f3f4f6'}
                disabled={!canEdit}
                onChange={(e) => updateMeta.mutate({ loginBgMode: 'COLOR', loginBgColor: e.target.value })}
                sx={{ width: 100 }}
              />
            )}
          </Stack>
        </Stack>
      </Paper>
    </Stack>
  );
}
