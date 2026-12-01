import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';

export interface CompanySettings {
  payslipEmailsEnabled: boolean;
  autosendEnabled: boolean;
  autosendDay: number | null;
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
