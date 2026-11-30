import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { PageResult } from '@/types/employee';

export interface SupportPayload {
  title: string;
  description?: string;
  documentUrl?: string;
}

export interface SupportRequest {
  id: string;
  title: string;
  description: string | null;
  documentUrl: string | null;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  response: string | null;
  respondedAt: string | null;
  createdAt: string;
}

export function useMySupport() {
  return useQuery({
    queryKey: ['support', 'mine'],
    queryFn: async () => {
      const r = await http.get<ApiResponse<PageResult<SupportRequest>>>('/support?size=50');
      return unwrap(r).content;
    },
  });
}

export function useRaiseSupport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SupportPayload) =>
      unwrap(await http.post<ApiResponse<unknown>>('/support', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['support'] }),
  });
}
