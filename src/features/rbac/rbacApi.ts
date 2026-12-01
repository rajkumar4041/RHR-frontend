import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';

export interface Permission {
  code: string;
  module: string;
  description: string | null;
}

export interface RoleView {
  id: string;
  code: string;
  name: string;
  description: string | null;
  system: boolean;
  rank: number;
  permissionCodes: string[];
  userCount: number;
  editable: boolean;
  assignable: boolean;
}

export interface RolesResponse {
  canManage: boolean;
  callerRank: number;
  roles: RoleView[];
}

export interface UserRoleView {
  id: string;
  name: string;
  email: string;
  roleIds: string[];
  roleCodes: string[];
  editable: boolean;
}

export interface UsersResponse {
  canManage: boolean;
  assignableRoleIds: string[];
  users: UserRoleView[];
}

export interface RolePayload {
  name: string;
  description?: string;
  permissionCodes: string[];
}

const keys = {
  permissions: ['rbac', 'permissions'] as const,
  roles: ['rbac', 'roles'] as const,
  users: ['rbac', 'users'] as const,
};

export function usePermissions() {
  return useQuery({
    queryKey: keys.permissions,
    queryFn: async () => unwrap(await http.get<ApiResponse<Permission[]>>('/rbac/permissions')),
  });
}

export function useRoles() {
  return useQuery({
    queryKey: keys.roles,
    queryFn: async () => unwrap(await http.get<ApiResponse<RolesResponse>>('/rbac/roles')),
  });
}

export function useRbacUsers() {
  return useQuery({
    queryKey: keys.users,
    queryFn: async () => unwrap(await http.get<ApiResponse<UsersResponse>>('/rbac/users')),
  });
}

export function useCreateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: RolePayload) =>
      unwrap(await http.post<ApiResponse<RoleView>>('/rbac/roles', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rbac'] }),
  });
}

export function useUpdateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: RolePayload & { id: string }) =>
      unwrap(await http.put<ApiResponse<RoleView>>(`/rbac/roles/${id}`, payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rbac'] }),
  });
}

export function useDeleteRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await http.delete(`/rbac/roles/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rbac'] }),
  });
}

export function useAssignRoles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, roleIds }: { userId: string; roleIds: string[] }) =>
      unwrap(await http.put<ApiResponse<UserRoleView>>(`/rbac/users/${userId}/roles`, { roleIds })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rbac'] }),
  });
}
