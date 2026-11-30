import { useMutation, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';

export interface SupportPayload {
  title: string;
  description?: string;
  documentUrl?: string;
}

export function useRaiseSupport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SupportPayload) =>
      unwrap(await http.post<ApiResponse<unknown>>('/support', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['support'] }),
  });
}
