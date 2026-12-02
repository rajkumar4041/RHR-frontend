import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';

export interface Device {
  id: string;
  name: string;
  location: string | null;
  deviceIdentifier: string;
  active: boolean;
  lastSeenAt: string | null;
}

export interface DeviceCreated {
  device: Device;
  token: string;
}

export interface Enrollment {
  id: string;
  externalUserId: string;
  employeeId: string;
  employeeName: string;
}

const key = {
  all: ['devices'] as const,
  list: ['devices', 'list'] as const,
  enrollments: (deviceId: string) => ['devices', deviceId, 'enrollments'] as const,
};

export function useDevices() {
  return useQuery({
    queryKey: key.list,
    queryFn: async () => unwrap(await http.get<ApiResponse<Device[]>>('/attendance/devices')),
  });
}

export function useRegisterDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { name: string; location?: string; deviceIdentifier: string }) =>
      unwrap(await http.post<ApiResponse<DeviceCreated>>('/attendance/devices', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: key.all }),
  });
}

export function useRotateDeviceToken() {
  return useMutation({
    mutationFn: async (deviceId: string) =>
      unwrap(await http.post<ApiResponse<{ token: string }>>(`/attendance/devices/${deviceId}/rotate-token`, {})),
  });
}

export function useSetDeviceActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ deviceId, active }: { deviceId: string; active: boolean }) =>
      unwrap(await http.patch<ApiResponse<Device>>(`/attendance/devices/${deviceId}?active=${active}`, {})),
    onSuccess: () => qc.invalidateQueries({ queryKey: key.all }),
  });
}

export function useDeleteDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (deviceId: string) => {
      await http.delete(`/attendance/devices/${deviceId}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key.all }),
  });
}

export function useEnrollments(deviceId?: string) {
  return useQuery({
    enabled: Boolean(deviceId),
    queryKey: key.enrollments(deviceId ?? ''),
    queryFn: async () =>
      unwrap(await http.get<ApiResponse<Enrollment[]>>(`/attendance/devices/${deviceId}/enrollments`)),
  });
}

export function useAddEnrollment(deviceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { externalUserId: string; employeeId: string }) =>
      unwrap(
        await http.post<ApiResponse<Enrollment>>(`/attendance/devices/${deviceId}/enrollments`, payload),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: key.enrollments(deviceId) }),
  });
}

export function useDeleteEnrollment(deviceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (enrollmentId: string) => {
      await http.delete(`/attendance/devices/${deviceId}/enrollments/${enrollmentId}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key.enrollments(deviceId) }),
  });
}

export interface SimulateResult {
  accepted: number;
  duplicates: number;
  unresolved: string[];
}

/** Mimic a machine: POST a swipe to the public ingest endpoint with a device token. */
export function useSimulateSwipe() {
  return useMutation({
    mutationFn: async ({
      token,
      userId,
      type,
    }: {
      token: string;
      userId: string;
      type?: 'IN' | 'OUT';
    }) =>
      unwrap(
        await http.post<ApiResponse<SimulateResult>>(
          '/devices/attendance',
          { events: [{ userId, at: new Date().toISOString(), type }] },
          { headers: { 'X-Device-Token': token } },
        ),
      ),
  });
}
