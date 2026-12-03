import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';

export interface CompanySettings {
  payslipEmailsEnabled: boolean;
  autosendEnabled: boolean;
  autosendDay: number | null;
  referralNotificationsEnabled: boolean;
  geofencePunchOutEnabled: boolean;
}

const settingsKey = ['company', 'settings'] as const;

export function useCompanySettings() {
  return useQuery({
    queryKey: settingsKey,
    queryFn: async () => unwrap(await http.get<ApiResponse<CompanySettings>>('/company/settings')),
  });
}

export function useUpdateCompanySettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CompanySettings) =>
      unwrap(await http.put<ApiResponse<CompanySettings>>('/company/settings', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: settingsKey }),
  });
}

/** Toggle new-opening notifications. Allowed for COMPANY_ADMIN / HR_MANAGER / RECRUITER. */
export function useSetReferralNotifications() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (enabled: boolean) =>
      unwrap(
        await http.patch<ApiResponse<CompanySettings>>('/company/settings/referral-notifications', {
          enabled,
        }),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: settingsKey }),
  });
}

/** Toggle whether punch-out must be inside an office location. COMPANY_ADMIN / HR_MANAGER. */
export function useSetGeofencePunchOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (enabled: boolean) =>
      unwrap(
        await http.patch<ApiResponse<CompanySettings>>('/company/settings/geofence-punch-out', {
          enabled,
        }),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: settingsKey }),
  });
}
