import { useState } from 'react';
import {
  Alert,
  CircularProgress,
  Divider,
  FormControlLabel,
  Paper,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { useCompanySettings, useUpdateCompanySettings } from '@/features/settings/settingsApi';
import { useHasAnyRole } from '@/features/auth/useRoles';
import { errorMessage } from '@/lib/axios';

export function ConfigurationPanel() {
  const hasAnyRole = useHasAnyRole();
  const canEdit = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER');
  const { data, isLoading } = useCompanySettings();
  const update = useUpdateCompanySettings();
  const [error, setError] = useState<string | null>(null);

  const toggle = async (payslipEmailsEnabled: boolean) => {
    setError(null);
    try {
      await update.mutateAsync({ payslipEmailsEnabled });
    } catch (err) {
      setError(errorMessage(err, 'Could not update settings'));
    }
  };

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 3, maxWidth: 640 }}>
      <Stack spacing={2}>
        <Typography variant="h6">Configuration</Typography>
        <Typography variant="body2" color="text.secondary">
          Company-wide settings. {canEdit ? '' : 'Only a company admin or HR manager can change these.'}
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <Divider />

        {isLoading || !data ? (
          <CircularProgress size={22} />
        ) : (
          <FormControlLabel
            control={
              <Switch
                checked={data.payslipEmailsEnabled}
                disabled={!canEdit || update.isPending}
                onChange={(e) => toggle(e.target.checked)}
              />
            }
            label={
              <Stack>
                <Typography variant="body2" fontWeight={600}>
                  Email payslips to employees
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  When on, each employee is emailed their payslip PDF once it's marked paid.
                </Typography>
              </Stack>
            }
          />
        )}
      </Stack>
    </Paper>
  );
}
