import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { PageResult } from '@/types/employee';
import type { AttendanceCheckPayload, AttendanceRecord } from '@/types/attendance';

export const attendanceKeys = {
  all: ['attendance'] as const,
  list: (page: number, size: number, employeeId?: string, from?: string, to?: string) =>
    [...attendanceKeys.all, 'list', page, size, employeeId ?? 'ALL', from ?? '', to ?? ''] as const,
};

interface ListParams {
  page: number;
  size: number;
  employeeId?: string;
  from?: string;
  to?: string;
}

export function useAttendance({ page, size, employeeId, from, to }: ListParams) {
  return useQuery({
    queryKey: attendanceKeys.list(page, size, employeeId, from, to),
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), size: String(size) });
      if (employeeId) params.set('employeeId', employeeId);
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      return unwrap(
        await http.get<ApiResponse<PageResult<AttendanceRecord>>>(
          `/attendance?${params.toString()}`,
        ),
      );
    },
  });
}

export function useCheckIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AttendanceCheckPayload) =>
      unwrap(await http.post<ApiResponse<AttendanceRecord>>('/attendance/check-in', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: attendanceKeys.all }),
  });
}

export function useCheckOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AttendanceCheckPayload) =>
      unwrap(await http.post<ApiResponse<AttendanceRecord>>('/attendance/check-out', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: attendanceKeys.all }),
  });
}

// --- Self punch (multiple in/out per day) ---------------------------------
export type PunchSource = 'SELF' | 'DEVICE';

export interface PunchItem {
  id: string;
  punchAt: string;
  type: 'IN' | 'OUT';
  source: PunchSource;
}

export interface DayPunches {
  workDate: string;
  nextPunchType: 'IN' | 'OUT';
  checkIn: string | null;
  checkOut: string | null;
  hoursWorked: number | null;
  status: string | null;
  punches: PunchItem[];
}

export interface RangePunch {
  workDate: string;
  punchAt: string;
  type: 'IN' | 'OUT';
  source: PunchSource;
}

/** All punch events in a date range — for the calendar's per-day "raw swipes". */
export function usePunchesRange(from?: string, to?: string, employeeId?: string | null) {
  return useQuery({
    enabled: Boolean(from && to),
    queryKey: [...attendanceKeys.all, 'punches', from, to, employeeId ?? 'me'],
    queryFn: async () => {
      const qs = new URLSearchParams({ from: from!, to: to! });
      if (employeeId) qs.set('employeeId', employeeId);
      return unwrap(await http.get<ApiResponse<RangePunch[]>>(`/attendance/punches?${qs.toString()}`));
    },
  });
}

export function useMyDay(date?: string) {
  return useQuery({
    queryKey: [...attendanceKeys.all, 'me', 'today', date ?? 'today'],
    queryFn: async () =>
      unwrap(
        await http.get<ApiResponse<DayPunches>>(
          `/attendance/me/today${date ? `?date=${date}` : ''}`,
        ),
      ),
  });
}

export function usePunch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (coords?: { latitude: number; longitude: number }) =>
      unwrap(await http.post<ApiResponse<DayPunches>>('/attendance/punch', coords ?? {})),
    onSuccess: () => qc.invalidateQueries({ queryKey: attendanceKeys.all }),
  });
}

// --- Office locations (geofencing) ----------------------------------------
export interface OfficeLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  active: boolean;
}

export interface OfficeLocationPayload {
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  active?: boolean;
}

const officeLocationKeys = [...attendanceKeys.all, 'locations'] as const;

export function useOfficeLocations(enabled = true) {
  return useQuery({
    enabled,
    queryKey: officeLocationKeys,
    queryFn: async () =>
      unwrap(await http.get<ApiResponse<OfficeLocation[]>>('/attendance/locations')),
  });
}

export function useSaveOfficeLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: OfficeLocationPayload & { id?: string }) =>
      unwrap(
        id
          ? await http.put<ApiResponse<OfficeLocation>>(`/attendance/locations/${id}`, payload)
          : await http.post<ApiResponse<OfficeLocation>>('/attendance/locations', payload),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: officeLocationKeys }),
  });
}

export function useDeleteOfficeLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await http.delete(`/attendance/locations/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: officeLocationKeys }),
  });
}

// --- Attendance rules (HR) -------------------------------------------------
export type AttendanceCalcMode = 'FIRST_LAST_SPAN' | 'ON_DESK' | 'FIRST_PUNCH_FIXED';

export interface AttendanceRule {
  id: string;
  roleCode: string | null;
  calcMode: AttendanceCalcMode;
  fullDayHours: number;
  halfDayHours: number;
  active: boolean;
}

export interface AttendanceRulePayload {
  roleCode?: string | null;
  calcMode: AttendanceCalcMode;
  fullDayHours: number;
  halfDayHours: number;
}

export function useAttendanceRules(enabled = true) {
  return useQuery({
    enabled,
    queryKey: [...attendanceKeys.all, 'rules'],
    queryFn: async () => unwrap(await http.get<ApiResponse<AttendanceRule[]>>('/attendance/rules')),
  });
}

export function useUpsertAttendanceRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AttendanceRulePayload) =>
      unwrap(await http.post<ApiResponse<AttendanceRule>>('/attendance/rules', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...attendanceKeys.all, 'rules'] }),
  });
}

export function useDeleteAttendanceRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await http.delete(`/attendance/rules/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [...attendanceKeys.all, 'rules'] }),
  });
}
