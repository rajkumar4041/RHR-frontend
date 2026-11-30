import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';

export interface PunchState {
  hasEmployee: boolean;
  checkedIn: boolean;
  checkInAt?: string | null;
  checkOutAt?: string | null;
}

export interface HomePerson {
  name: string;
  employeeCode: string | null;
  date: string | null;
}

export interface HomeAnniversary {
  name: string;
  employeeCode: string | null;
  years: number;
}

export interface HomeBalance {
  leaveType: string;
  entitled: number;
  used: number;
  remaining: number;
}

export interface HomeData {
  employeeId: string | null;
  employeeCode: string | null;
  lastLoginAt: string | null;
  punch: PunchState;
  pendingLeaveApprovals: number;
  newHires: HomePerson[];
  birthdays: HomePerson[];
  anniversaries: HomeAnniversary[];
  leaveBalances: HomeBalance[];
}

export const dashboardKeys = {
  home: ['dashboard', 'home'] as const,
};

export function useHome() {
  return useQuery({
    queryKey: dashboardKeys.home,
    queryFn: async () => unwrap(await http.get<ApiResponse<HomeData>>('/dashboard/home')),
  });
}

function today(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function usePunch(employeeId: string | null) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: dashboardKeys.home });
  const checkIn = useMutation({
    mutationFn: async () => {
      await http.post('/attendance/check-in', { employeeId, workDate: today() });
    },
    onSuccess: invalidate,
  });
  const checkOut = useMutation({
    mutationFn: async () => {
      await http.post('/attendance/check-out', { employeeId, workDate: today() });
    },
    onSuccess: invalidate,
  });
  return { checkIn, checkOut };
}
