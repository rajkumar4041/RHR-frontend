import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import { useAuthStore } from '@/stores/authStore';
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
  myRegularizationsThisMonth: ApplyCount;
  myLeavesThisMonth: ApplyCount;
  myWfhThisMonth: ApplyCount;
}

export interface ApplyCount {
  total: number;
  pending: number;
  approved: number;
}

export interface StatCount {
  label: string;
  value: number;
}

export interface AdminStats {
  totalEmployees: number;
  joinedToday: number;
  joinedThisMonth: number;
  onLeaveToday: number;
  presentToday: number;
  pendingLeaveApprovals: number;
  byDepartment: StatCount[];
  attendanceToday: StatCount[];
}

export const dashboardKeys = {
  home: ['dashboard', 'home'] as const,
  adminStats: ['dashboard', 'admin-stats'] as const,
};

export function useHome() {
  const isPlatformAdmin = useAuthStore((s) => s.user?.platformAdmin ?? false);
  return useQuery({
    queryKey: dashboardKeys.home,
    queryFn: async () => unwrap(await http.get<ApiResponse<HomeData>>('/dashboard/home')),
    enabled: !isPlatformAdmin,
  });
}

export function useAdminStats(enabled: boolean) {
  return useQuery({
    queryKey: dashboardKeys.adminStats,
    queryFn: async () => unwrap(await http.get<ApiResponse<AdminStats>>('/dashboard/admin-stats')),
    enabled,
  });
}

/** Employees who joined in a specific month (year + 1-based month). */
export function useNewJoiners(year: number, month: number) {
  return useQuery({
    queryKey: ['dashboard', 'new-joiners', year, month],
    queryFn: async () =>
      unwrap(
        await http.get<ApiResponse<HomePerson[]>>(`/dashboard/new-joiners?year=${year}&month=${month}`),
      ),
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
