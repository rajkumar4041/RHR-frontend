import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { PageResult } from '@/types/employee';

export interface SupportPayload {
  title: string;
  description?: string;
  documentUrl?: string;
  file?: File | null;
}

export interface SupportRequest {
  id: string;
  title: string;
  description: string | null;
  documentUrl: string | null;
  hasDocument: boolean;
  documentName: string | null;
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
    mutationFn: async (payload: SupportPayload) => {
      const form = new FormData();
      form.append('title', payload.title);
      if (payload.description) form.append('description', payload.description);
      if (payload.documentUrl) form.append('documentUrl', payload.documentUrl);
      if (payload.file) form.append('file', payload.file);
      return unwrap(await http.post<ApiResponse<unknown>>('/support', form));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['support'] }),
  });
}

/** Fetch a support request's uploaded document (with auth) and trigger a download. */
export function useDownloadSupportDocument(scope: 'own' | 'platform' = 'own') {
  return useMutation({
    mutationFn: async (req: { id: string; name?: string | null }) => {
      const base = scope === 'platform' ? `/platform/support/${req.id}/document` : `/support/${req.id}/document`;
      const res = await http.get<Blob>(base, { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = req.name || 'support-document';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    },
  });
}
