import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { PageResult } from '@/types/employee';

export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface RegularizationRequest {
  id: string;
  employeeId: string;
  employeeName: string | null;
  workDate: string;
  checkIn: string | null;
  checkOut: string | null;
  reason: string | null;
  status: RequestStatus;
}

export interface WfhRequest {
  id: string;
  employeeId: string;
  employeeName: string | null;
  startDate: string;
  endDate: string;
  reason: string | null;
  status: RequestStatus;
}

export const requestKeys = {
  reg: ['attendance', 'regularizations'] as const,
  wfh: ['attendance', 'wfh'] as const,
};

// --- Regularization --------------------------------------------------------
export function useRegularizations(page: number, size: number, status?: string) {
  return useQuery({
    queryKey: [...requestKeys.reg, page, status ?? 'ALL'],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), size: String(size) });
      if (status) p.set('status', status);
      return unwrap(
        await http.get<ApiResponse<PageResult<RegularizationRequest>>>(`/attendance/regularizations?${p}`),
      );
    },
  });
}

export function useApplyRegularization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { employeeId?: string; workDate: string; checkIn?: string; checkOut?: string; reason?: string }) =>
      unwrap(await http.post<ApiResponse<RegularizationRequest>>('/attendance/regularizations', body)),
    onSuccess: () => qc.invalidateQueries({ queryKey: requestKeys.reg }),
  });
}

export function useDecideRegularization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'approve' | 'reject' }) =>
      unwrap(await http.post<ApiResponse<RegularizationRequest>>(`/attendance/regularizations/${id}/${action}`, {})),
    onSuccess: () => qc.invalidateQueries({ queryKey: requestKeys.reg }),
  });
}

// --- Work from home --------------------------------------------------------
export function useWfhRequests(page: number, size: number, status?: string) {
  return useQuery({
    queryKey: [...requestKeys.wfh, page, status ?? 'ALL'],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), size: String(size) });
      if (status) p.set('status', status);
      return unwrap(await http.get<ApiResponse<PageResult<WfhRequest>>>(`/attendance/wfh?${p}`));
    },
  });
}

export function useApplyWfh() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { employeeId?: string; startDate: string; endDate: string; reason?: string }) =>
      unwrap(await http.post<ApiResponse<WfhRequest>>('/attendance/wfh', body)),
    onSuccess: () => qc.invalidateQueries({ queryKey: requestKeys.wfh }),
  });
}

export function useDecideWfh() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'approve' | 'reject' }) =>
      unwrap(await http.post<ApiResponse<WfhRequest>>(`/attendance/wfh/${id}/${action}`, {})),
    onSuccess: () => qc.invalidateQueries({ queryKey: requestKeys.wfh }),
  });
}
