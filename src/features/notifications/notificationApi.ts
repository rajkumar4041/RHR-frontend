import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { PageResult } from '@/types/employee';

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  entityType: string | null;
  entityId: string | null;
  read: boolean;
  createdAt: string;
}

export const notificationKeys = {
  all: ['notifications'] as const,
  list: ['notifications', 'list'] as const,
  unread: ['notifications', 'unread'] as const,
};

export function useNotifications() {
  return useQuery({
    queryKey: notificationKeys.list,
    queryFn: async () =>
      unwrap(await http.get<ApiResponse<PageResult<NotificationItem>>>('/notifications?page=0&size=20')),
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: notificationKeys.unread,
    queryFn: async () =>
      unwrap(await http.get<ApiResponse<{ count: number }>>('/notifications/unread-count')),
    refetchInterval: 60_000,
  });
}

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await http.post(`/notifications/${id}/read`, {});
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await http.post('/notifications/read-all', {});
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}

/** Request types that can be approved/rejected straight from a notification. */
const DECIDE_PATHS: Record<string, string> = {
  LEAVE: '/leave/requests',
  REGULARIZATION: '/attendance/regularizations',
  WFH: '/attendance/wfh',
};

export function isDecidable(entityType: string | null): boolean {
  return Boolean(entityType && entityType in DECIDE_PATHS);
}

/** Approve or reject the request a notification points at, then refresh related views. */
export function useDecideFromNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      entityType,
      entityId,
      action,
    }: {
      entityType: string;
      entityId: string;
      action: 'approve' | 'reject';
    }) => {
      const base = DECIDE_PATHS[entityType];
      if (!base) throw new Error(`Cannot act on ${entityType} from a notification`);
      await http.post(`${base}/${entityId}/${action}`, {});
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.all });
      qc.invalidateQueries({ queryKey: ['leave'] });
      qc.invalidateQueries({ queryKey: ['attendance'] });
    },
  });
}
