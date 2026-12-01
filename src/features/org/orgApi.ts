import { useQuery } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';

export interface OrgNode {
  employeeId: string;
  name: string;
  employeeCode: string | null;
  jobPosition: string | null;
  departmentName: string | null;
  managerId: string | null;
  isMe: boolean;
  reports: OrgNode[];
}

export interface OrgChart {
  meId: string | null;
  roots: OrgNode[];
}

export function useOrgChart() {
  return useQuery({
    queryKey: ['org', 'chart'],
    queryFn: async () => unwrap(await http.get<ApiResponse<OrgChart>>('/org/chart')),
  });
}
