import { useQuery } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

export function useUsers() {
  return useQuery({
    queryKey: ['users', 'directory'],
    queryFn: async () => unwrap(await http.get<ApiResponse<UserSummary[]>>('/users')),
    staleTime: 5 * 60_000,
  });
}
