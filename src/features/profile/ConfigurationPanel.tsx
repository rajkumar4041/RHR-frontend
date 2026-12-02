import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  FormControlLabel,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import UploadIcon from '@mui/icons-material/UploadFileOutlined';
import { SearchSelect } from '@/components/SearchSelect';
import { useCompanySettings, useUpdateCompanySettings } from '@/features/settings/settingsApi';
import {
  useBranding,
  useUpdateBrandingMeta,
  useUploadBrandingImage,
  useClearBrandingImage,
  brandingImageUrl,
  type BrandingKind,
  type BrandingMeta,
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

  // Every meta save must carry the full set (the backend replaces all fields).
  const saveMeta = (patch: Partial<BrandingMeta>) =>
    updateMeta.mutate({
      loginBgMode: branding?.loginBgMode ?? 'DEFAULT',
      loginBgColor: branding?.loginBgColor,
      themeColor: branding?.themeColor,
      printHeaderLeft: branding?.printHeaderLeft,
      printHeaderCenter: branding?.printHeaderCenter,
      printHeaderRight: branding?.printHeaderRight,
      printFooterLeft: branding?.printFooterLeft,
      printFooterCenter: branding?.printFooterCenter,
      printFooterRight: branding?.printFooterRight,
      ...patch,
    });

  // Colour pickers fire continuously while dragging — debounce the save.
  const metaTimer = useRef<ReturnType<typeof setTimeout>>();
  const saveMetaDebounced = (patch: Partial<BrandingMeta>) => {
    clearTimeout(metaTimer.current);
    metaTimer.current = setTimeout(() => saveMeta(patch), 300);
  };
  const [themeColorLocal, setThemeColorLocal] = useState<string | null>(null);
  const [bgColorLocal, setBgColorLocal] = useState<string | null>(null);
  const themeColor = themeColorLocal ?? branding?.themeColor ?? '#4f46e5';
  const bgColor = bgColorLocal ?? branding?.loginBgColor ?? '#f3f4f6';

  // Print header/footer text — edited locally, saved only on "Set".
  const [printForm, setPrintForm] = useState({ hl: '', hc: '', hr: '', fl: '', fc: '', fr: '' });
  const [printSaved, setPrintSaved] = useState(false);
  useEffect(() => {
    if (branding) {
      setPrintForm({
        hl: branding.printHeaderLeft ?? '',
        hc: branding.printHeaderCenter ?? '',
        hr: branding.printHeaderRight ?? '',
        fl: branding.printFooterLeft ?? '',
        fc: branding.printFooterCenter ?? '',
        fr: branding.printFooterRight ?? '',
      });
    }
  }, [branding]);
  const setPrint = (k: keyof typeof printForm, v: string) =>
    setPrintForm((f) => ({ ...f, [k]: v }));
  const savePrint = () => {
    saveMeta({
      printHeaderLeft: printForm.hl.trim() || null,
      printHeaderCenter: printForm.hc.trim() || null,
      printHeaderRight: printForm.hr.trim() || null,
      printFooterLeft: printForm.fl.trim() || null,
      printFooterCenter: printForm.fc.trim() || null,
      printFooterRight: printForm.fr.trim() || null,
    });
    setPrintSaved(true);
    setTimeout(() => setPrintSaved(false), 2000);
  };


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
                <SearchSelect
                  size="small"
                  label="Send on day"
                  value={String(settings.autosendDay ?? 1)}
                  disabled={!canEdit}
                  onChange={(e) => saveSettings({ autosendDay: Number(e.target.value) })}
                  sx={{ maxWidth: 160 }}
                  disableClearable
                  options={Array.from({ length: 28 }, (_, i) => i + 1).map((d) => ({
                    value: String(d),
                    label: `Day ${d}`,
                  }))}
                />
              )}
            </>
          )}
        </Stack>
      </Paper>

      {/* Recruitment */}
      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3 }}>
        <Stack spacing={2}>
          <Typography variant="h6">Recruitment</Typography>
          <Divider />
          {isLoading || !settings ? (
            <CircularProgress size={22} />
          ) : (
            <FormControlLabel
              control={
                <Switch
                  checked={settings.referralNotificationsEnabled}
                  disabled={!canEdit || updateSettings.isPending}
                  onChange={(e) => saveSettings({ referralNotificationsEnabled: e.target.checked })}
                />
              }
              label={
                <Stack>
                  <Typography variant="body2" fontWeight={600}>
                    Notify all employees of new openings
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    When a job is posted, every employee gets an in-app notification so they can refer
                    someone from the Refer tab.
                  </Typography>
                </Stack>
              }
            />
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
          {/* Theme colour */}
          <Stack direction="row" spacing={2} alignItems="center">
            <TextField
              type="color"
              size="small"
              label="Theme colour"
              value={themeColor}
              disabled={!canEdit}
              onChange={(e) => {
                setThemeColorLocal(e.target.value);
                saveMetaDebounced({ themeColor: e.target.value });
              }}
              sx={{ width: 120 }}
            />
            <Typography variant="caption" color="text.secondary">
              Applied as the primary accent across the app for your company.
            </Typography>
            {branding?.themeColor && canEdit && (
              <Button
                size="small"
                onClick={() => {
                  setThemeColorLocal(null);
                  saveMeta({ themeColor: null });
                }}
              >
                Reset
              </Button>
            )}
          </Stack>

          <Divider />
          {/* Login background */}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
            <SearchSelect
              size="small"
              label="Login background"
              value={mode}
              disabled={!canEdit}
              onChange={(e) => saveMeta({ loginBgMode: e.target.value })}
              sx={{ minWidth: 200 }}
              disableClearable
              options={[
                { value: 'DEFAULT', label: 'Default (RHR)' },
                { value: 'IMAGE', label: 'Uploaded image' },
                { value: 'COLOR', label: 'Solid colour' },
              ]}
            />
            {mode === 'COLOR' && (
              <TextField
                type="color"
                size="small"
                label="Colour"
                value={bgColor}
                disabled={!canEdit}
                onChange={(e) => {
                  setBgColorLocal(e.target.value);
                  saveMetaDebounced({ loginBgMode: 'COLOR', loginBgColor: e.target.value });
                }}
                sx={{ width: 100 }}
              />
            )}
          </Stack>
        </Stack>
      </Paper>

      {/* Print (payslip header/footer) */}
      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3 }}>
        <Stack spacing={2.5}>
          <Typography variant="h6">Print configuration</Typography>
          <Typography variant="body2" color="text.secondary">
            Header &amp; footer for printed payslips — set left / centre / right text, then press Set.
            Or upload an image instead. Leave blank to use the defaults.
          </Typography>
          <Divider />

          {/* Header */}
          <Typography variant="subtitle2">Header</Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TextField size="small" label="Left" fullWidth disabled={!canEdit}
              value={printForm.hl} onChange={(e) => setPrint('hl', e.target.value)} />
            <TextField size="small" label="Centre" fullWidth disabled={!canEdit}
              value={printForm.hc} onChange={(e) => setPrint('hc', e.target.value)} />
            <TextField size="small" label="Right" fullWidth disabled={!canEdit}
              value={printForm.hr} onChange={(e) => setPrint('hr', e.target.value)} />
          </Stack>
          <ImageUploader label="…or header image (overrides text)" kind="print-header"
            hasImage={!!branding?.hasPrintHeaderImage} slug={slug} canEdit={canEdit} />

          <Divider />

          {/* Footer */}
          <Typography variant="subtitle2">Footer</Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TextField size="small" label="Left" fullWidth disabled={!canEdit}
              value={printForm.fl} onChange={(e) => setPrint('fl', e.target.value)} />
            <TextField size="small" label="Centre" fullWidth disabled={!canEdit}
              value={printForm.fc} onChange={(e) => setPrint('fc', e.target.value)} />
            <TextField size="small" label="Right" fullWidth disabled={!canEdit}
              value={printForm.fr} onChange={(e) => setPrint('fr', e.target.value)} />
          </Stack>
          <ImageUploader label="…or footer image (overrides text)" kind="print-footer"
            hasImage={!!branding?.hasPrintFooterImage} slug={slug} canEdit={canEdit} />

          {canEdit && (
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Button variant="contained" onClick={savePrint} disabled={updateMeta.isPending}>
                {updateMeta.isPending ? 'Saving…' : 'Set'}
              </Button>
              {printSaved && (
                <Typography variant="caption" color="success.main">
                  Saved
                </Typography>
              )}
            </Stack>
          )}
        </Stack>
      </Paper>
    </Stack>
  );
}
