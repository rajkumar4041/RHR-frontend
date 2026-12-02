import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { PageResult } from '@/types/employee';
import type {
  GeneratePayslipPayload,
  Payslip,
  PayslipStatus,
  SalaryStructure,
  SalaryStructurePayload,
} from '@/types/payroll';

export const payrollKeys = {
  all: ['payroll'] as const,
  payslips: (page: number, size: number, employeeId?: string, year?: number) =>
    [...payrollKeys.all, 'payslips', page, size, employeeId ?? 'ALL', year ?? 'ALL'] as const,
  structures: (employeeId?: string) =>
    [...payrollKeys.all, 'structures', employeeId ?? 'ALL'] as const,
};

interface PayslipListParams {
  page: number;
  size: number;
  employeeId?: string;
  year?: number;
}

export function usePayslips({ page, size, employeeId, year }: PayslipListParams) {
  return useQuery({
    queryKey: payrollKeys.payslips(page, size, employeeId, year),
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), size: String(size) });
      if (employeeId) params.set('employeeId', employeeId);
      if (year) params.set('year', String(year));
      return unwrap(
        await http.get<ApiResponse<PageResult<Payslip>>>(`/payroll/payslips?${params.toString()}`),
      );
    },
  });
}

export interface SalaryRow {
  employeeId: string;
  employeeCode: string;
  name: string;
  email: string;
  basic: number;
  hra: number;
  allowances: number;
  variable: number;
  deductions: number;
  gross: number;
  net: number;
  effectiveFrom: string | null;
}

/** All employees with their current salary (admin/HR/finance/payroll only). */
export function useAllSalaries() {
  return useQuery({
    queryKey: [...payrollKeys.all, 'salaries', 'all'],
    queryFn: async () => unwrap(await http.get<ApiResponse<SalaryRow[]>>('/payroll/structures/all')),
  });
}

export function useSalaryStructures(employeeId?: string) {
  return useQuery({
    queryKey: payrollKeys.structures(employeeId),
    queryFn: async () => {
      const params = new URLSearchParams();
      if (employeeId) params.set('employeeId', employeeId);
      const qs = params.toString();
      return unwrap(
        await http.get<ApiResponse<SalaryStructure[]>>(
          `/payroll/structures${qs ? `?${qs}` : ''}`,
        ),
      );
    },
    enabled: Boolean(employeeId),
  });
}

export function useGeneratePayslip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: GeneratePayslipPayload) =>
      unwrap(await http.post<ApiResponse<Payslip>>('/payroll/payslips', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: payrollKeys.all }),
  });
}

export function useApprovePayslip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(await http.post<ApiResponse<Payslip>>(`/payroll/payslips/${id}/approve`, {})),
    onSuccess: () => qc.invalidateQueries({ queryKey: payrollKeys.all }),
  });
}

export function usePayPayslip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap(await http.post<ApiResponse<Payslip>>(`/payroll/payslips/${id}/pay`, {})),
    onSuccess: () => qc.invalidateQueries({ queryKey: payrollKeys.all }),
  });
}

export function useAssignSalaryStructure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SalaryStructurePayload) =>
      unwrap(await http.post<ApiResponse<SalaryStructure>>('/payroll/structures', payload)),
    onSuccess: () => qc.invalidateQueries({ queryKey: payrollKeys.all }),
  });
}

// --- Employee self-payroll ------------------------------------------------
export interface SalaryBreakdown {
  basic: number;
  hra: number;
  allowances: number;
  variable: number;
  deductions: number;
  gross: number;
  net: number;
  effectiveFrom: string | null;
}

export interface MonthNet {
  month: number;
  net: number;
}

export interface SelfPayslip {
  id: string;
  month: number;
  year: number;
  gross: number;
  totalDeductions: number;
  net: number;
  status: PayslipStatus;
  generatedAt: string | null;
}

export interface PayrollSelfSummary {
  currentStructure: SalaryBreakdown | null;
  year: number;
  thisMonthNet: number;
  lastMonthNet: number;
  yearToDateNet: number;
  monthlySeries: MonthNet[];
  payslips: SelfPayslip[];
}

export function usePayrollSelf(year?: number) {
  return useQuery({
    queryKey: ['payroll', 'me', year ?? 'current'],
    queryFn: async () =>
      unwrap(
        await http.get<ApiResponse<PayrollSelfSummary>>(
          `/payroll/me${year ? `?year=${year}` : ''}`,
        ),
      ),
  });
}

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Fetch an own payslip PDF (with the auth token) and trigger a browser download. */
export function useDownloadPayslip() {
  return useMutation({
    mutationFn: async (slip: { id: string; month: number; year: number }) => {
      const res = await http.get<Blob>(`/payroll/me/payslips/${slip.id}/pdf`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `payslip-${MONTH_ABBR[slip.month - 1]}-${slip.year}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    },
  });
}
