import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type {
  Department,
  DepartmentMember,
  Designation,
  Employee,
  EmployeePayload,
  PageResult,
} from '@/types/employee';

export const employeeKeys = {
  all: ['employees'] as const,
  list: (page: number, size: number, status?: string) =>
    [...employeeKeys.all, 'list', page, size, status ?? 'ALL'] as const,
  detail: (id: string) => [...employeeKeys.all, 'detail', id] as const,
};

export const orgKeys = {
  departments: ['org', 'departments'] as const,
  designations: ['org', 'designations'] as const,
};

// --- Employee documents ---------------------------------------------------
export interface EmployeeDocument {
  id: string;
  category: string;
  name: string;
  contentType: string | null;
  fileSize: number | null;
  createdAt: string;
}

export function useEmployeeDocuments(employeeId?: string) {
  return useQuery({
    enabled: Boolean(employeeId),
    queryKey: [...employeeKeys.all, employeeId, 'documents'],
    queryFn: async () =>
      unwrap(await http.get<ApiResponse<EmployeeDocument[]>>(`/employees/${employeeId}/documents`)),
  });
}

export function useUploadEmployeeDocument(employeeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ category, name, file }: { category: string; name?: string; file: File }) => {
      const form = new FormData();
      form.append('category', category);
      if (name) form.append('name', name);
      form.append('file', file);
      return unwrap(await http.post<ApiResponse<EmployeeDocument>>(`/employees/${employeeId}/documents`, form));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [...employeeKeys.all, employeeId, 'documents'] }),
  });
}

export function useDeleteEmployeeDocument(employeeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (docId: string) => {
      await http.delete(`/employees/${employeeId}/documents/${docId}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [...employeeKeys.all, employeeId, 'documents'] }),
  });
}

export function useDownloadEmployeeDocument(employeeId: string) {
  return useMutation({
    mutationFn: async (doc: { id: string; name: string }) => {
      const res = await http.get<Blob>(`/employees/${employeeId}/documents/${doc.id}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.name || 'document';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    },
  });
}

// --- Company-wide documents view -----------------------------------------
export interface DocumentWithEmployee {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string | null;
  category: string;
  name: string;
  contentType: string | null;
  fileSize: number | null;
  createdAt: string;
}

/** Admin/HR: upload a document for any employee from the company Documents view. */
export function useAdminUploadDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ employeeId, category, file }: { employeeId: string; category: string; file: File }) => {
      const form = new FormData();
      form.append('category', category);
      form.append('file', file);
      return unwrap(await http.post<ApiResponse<EmployeeDocument>>(`/employees/${employeeId}/documents`, form));
    },
    onSuccess: (_data, { employeeId }) => {
      qc.invalidateQueries({ queryKey: ['documents'] });
      qc.invalidateQueries({ queryKey: [...employeeKeys.all, employeeId, 'documents'] });
    },
  });
}

/** Admin/HR: every document in the company, optionally filtered to one employee. */
export function useAllDocuments(employeeId?: string, enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['documents', 'all', employeeId ?? 'ALL'],
    queryFn: async () => {
      const qs = employeeId ? `?employeeId=${employeeId}` : '';
      return unwrap(await http.get<ApiResponse<DocumentWithEmployee[]>>(`/documents${qs}`));
    },
  });
}

/** Employee: only the current user's own documents. */
export function useMyDocuments(enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['documents', 'me'],
    queryFn: async () =>
      unwrap(await http.get<ApiResponse<EmployeeDocument[]>>('/documents/me')),
  });
}

/** Download a document from the company-wide view (admin/HR or owner). */
export function useDownloadDocument() {
  return useMutation({
    mutationFn: async (doc: { id: string; name: string }) => {
      const res = await http.get<Blob>(`/documents/${doc.id}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.name || 'document';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    },
  });
}

interface ListParams {
  page: number;
  size: number;
  status?: string;
  minYears?: number;
  /** Free-text search over name, email and code. */
  q?: string;
  /** Skip the request entirely when false (e.g. a role that can't list employees). */
  enabled?: boolean;
}

export function useEmployees({ page, size, status, minYears, q, enabled = true }: ListParams) {
  return useQuery({
    enabled,
    queryKey: [...employeeKeys.list(page, size, status), minYears ?? 0, q ?? ''],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), size: String(size) });
      if (status) params.set('status', status);
      if (minYears) params.set('minYears', String(minYears));
      if (q) params.set('q', q);
      return unwrap(
        await http.get<ApiResponse<PageResult<Employee>>>(`/employees?${params.toString()}`),
      );
    },
  });
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: EmployeePayload) =>
      unwrap(await http.post<ApiResponse<Employee>>('/employees', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: employeeKeys.all }),
  });
}

export function useUpdateEmployee(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: EmployeePayload) =>
      unwrap(await http.put<ApiResponse<Employee>>(`/employees/${id}`, payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: employeeKeys.all }),
  });
}

/** Create (if needed) the employee's login and (re)send a set-password link. */
export function useInviteEmployeeLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(await http.post<ApiResponse<Employee>>(`/employees/${id}/invite`, {})),
    onSuccess: () => qc.invalidateQueries({ queryKey: employeeKeys.all }),
  });
}

export function useDeleteEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await http.delete(`/employees/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: employeeKeys.all }),
  });
}

export function useDepartments() {
  return useQuery({
    queryKey: orgKeys.departments,
    queryFn: async () =>
      unwrap(await http.get<ApiResponse<Department[]>>('/org/departments')),
    staleTime: 5 * 60_000,
  });
}

export interface DepartmentPayload {
  name: string;
  code: string;
  description?: string | null;
  managerId?: string | null;
}

export function useCreateDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: DepartmentPayload) =>
      unwrap(await http.post<ApiResponse<Department>>('/org/departments', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: orgKeys.departments }),
  });
}

export function useUpdateDepartment(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: DepartmentPayload) =>
      unwrap(await http.put<ApiResponse<Department>>(`/org/departments/${id}`, payload)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orgKeys.departments });
      qc.invalidateQueries({ queryKey: ['org', 'chart'] });
    },
  });
}

export function useDepartmentMembers(deptId?: string) {
  return useQuery({
    enabled: Boolean(deptId),
    queryKey: ['org', 'departments', deptId, 'members'],
    queryFn: async () =>
      unwrap(await http.get<ApiResponse<DepartmentMember[]>>(`/org/departments/${deptId}/members`)),
  });
}

export function useAssignDepartmentMembers(deptId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (employeeIds: string[]) =>
      unwrap(
        await http.post<ApiResponse<DepartmentMember[]>>(`/org/departments/${deptId}/members`, {
          employeeIds,
        }),
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['org', 'departments', deptId, 'members'] });
      qc.invalidateQueries({ queryKey: employeeKeys.all });
      qc.invalidateQueries({ queryKey: ['org', 'chart'] });
    },
  });
}

/** Inline change of an employee's department from the employee table. */
export function useChangeEmployeeDepartment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      employeeId,
      departmentId,
      previousDepartmentId,
    }: {
      employeeId: string;
      departmentId: string | null;
      previousDepartmentId: string | null;
    }) => {
      if (departmentId) {
        // Assigning also sets the department manager as the reporting manager.
        await http.post(`/org/departments/${departmentId}/members`, { employeeIds: [employeeId] });
      } else if (previousDepartmentId) {
        await http.delete(`/org/departments/${previousDepartmentId}/members/${employeeId}`);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: employeeKeys.all });
      qc.invalidateQueries({ queryKey: ['org', 'chart'] });
    },
  });
}

export function useRemoveDepartmentMember(deptId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (employeeId: string) => {
      await http.delete(`/org/departments/${deptId}/members/${employeeId}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['org', 'departments', deptId, 'members'] });
      qc.invalidateQueries({ queryKey: employeeKeys.all });
    },
  });
}

export function useDesignations() {
  return useQuery({
    queryKey: orgKeys.designations,
    queryFn: async () =>
      unwrap(await http.get<ApiResponse<Designation[]>>('/org/designations')),
    staleTime: 5 * 60_000,
  });
}

export function useCreateDesignation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { title: string; code: string }) =>
      unwrap(await http.post<ApiResponse<Designation>>('/org/designations', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: orgKeys.designations }),
  });
}
