import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { PageResult } from '@/types/employee';
import type { PlatformMetrics, PlatformPlan, TenantSummary } from '@/types/platform';

export const platformKeys = {
  all: ['platform'] as const,
  metrics: ['platform', 'metrics'] as const,
  tenants: (page: number) => ['platform', 'tenants', page] as const,
  plans: ['platform', 'plans'] as const,
};

export function usePlatformMetrics(period?: { from?: string | null; to?: string | null }) {
  const from = period?.from ?? null;
  const to = period?.to ?? null;
  return useQuery({
    queryKey: [...platformKeys.metrics, from, to],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (from) qs.set('from', from);
      if (to) qs.set('to', to);
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      return unwrap(await http.get<ApiResponse<PlatformMetrics>>(`/platform/metrics${suffix}`));
    },
  });
}

export function usePlatformTenants(page: number, size: number) {
  return useQuery({
    queryKey: platformKeys.tenants(page),
    queryFn: async () =>
      unwrap(
        await http.get<ApiResponse<PageResult<TenantSummary>>>(
          `/platform/tenants?page=${page}&size=${size}`,
        ),
      ),
  });
}

export type TenantStatus = 'TRIAL' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';

export function useSetTenantStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: TenantStatus }) =>
      unwrap(
        await http.post<ApiResponse<TenantSummary>>(`/platform/tenants/${id}/status`, { status }),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: platformKeys.all }),
  });
}

export function usePlatformPlans() {
  return useQuery({
    queryKey: platformKeys.plans,
    queryFn: async () => unwrap(await http.get<ApiResponse<PlatformPlan[]>>('/platform/plans')),
  });
}

export function useUpsertPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      code: string;
      name: string;
      priceMonthly: number;
      priceAnnual: number;
      currency?: string;
      employeeLimit?: number | null;
      storageLimitMb?: number | null;
      active?: boolean;
    }) => unwrap(await http.post<ApiResponse<PlatformPlan>>('/platform/plans', body)),
    onSuccess: () => qc.invalidateQueries({ queryKey: platformKeys.plans }),
  });
}

// --- Revenue + support ----------------------------------------------------
export type PaymentStatus = 'PAID' | 'PARTIAL' | 'UNPAID' | 'NO_INVOICE';

export interface CompanyBilling {
  tenantId: string;
  company: string;
  slug: string;
  email: string | null;
  planCode: string | null;
  subscriptionStatus: string;
  latestInvoiceStatus: string;
  paymentStatus: PaymentStatus;
  monthlyAmount: number | null;
  employeeLimit: number | null;
  billed: number;
  paid: number;
  lastPaidAt: string | null;
  outstanding: number;
}

export interface Revenue {
  from: string | null;
  to: string | null;
  billed: number;
  totalCollected: number;
  outstanding: number;
  mrr: number;
  arr: number;
  paidCompanies: number;
  unpaidCompanies: number;
  companies: CompanyBilling[];
}

export interface Period {
  from?: string | null;
  to?: string | null;
}

export interface PlatformSupportItem {
  id: string;
  company: string;
  companySlug: string | null;
  companyEmail: string | null;
  title: string;
  description: string | null;
  documentUrl: string | null;
  hasDocument: boolean;
  documentName: string | null;
  status: string;
  response: string | null;
  createdAt: string;
}

export function useSetTenantBilling() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      amount,
      employeeLimit,
      dueDate,
    }: {
      id: string;
      amount: number;
      employeeLimit?: number | null;
      dueDate?: string;
    }) => {
      await http.post(`/platform/tenants/${id}/billing`, {
        amount,
        employeeLimit: employeeLimit ?? null,
        dueDate: dueDate ?? null,
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: platformKeys.all }),
  });
}

export function useSendPaymentReminder() {
  return useMutation({
    mutationFn: async (id: string) => {
      await http.post(`/platform/tenants/${id}/payment-reminder`, {});
    },
  });
}

export function useRevenue(period?: Period) {
  const from = period?.from ?? null;
  const to = period?.to ?? null;
  return useQuery({
    queryKey: ['platform', 'revenue', from, to],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (from) qs.set('from', from);
      if (to) qs.set('to', to);
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      return unwrap(await http.get<ApiResponse<Revenue>>(`/platform/revenue${suffix}`));
    },
  });
}

export function usePlatformSupport() {
  return useQuery({
    queryKey: ['platform', 'support'],
    queryFn: async () => {
      const r = await http.get<ApiResponse<{ content: PlatformSupportItem[] }>>('/platform/support?size=50');
      return unwrap(r).content;
    },
  });
}

export function useRespondSupport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await http.post(`/platform/support/${id}/respond`, { status });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['platform', 'support'] }),
  });
}

// --- Plan-change requests -------------------------------------------------
export interface PlanRequestItem {
  id: string;
  companyName: string;
  requesterName: string | null;
  requesterEmail: string;
  planType: 'UNLIMITED' | 'PER_EMPLOYEE';
  employeesStated: number | null;
  employeesOnSystem: number;
  status: 'NEW' | 'CONTACTED' | 'CLOSED';
  createdAt: string;
}

export function usePlanRequests() {
  return useQuery({
    queryKey: ['platform', 'plan-requests'],
    queryFn: async () => {
      const r = await http.get<ApiResponse<{ content: PlanRequestItem[] }>>('/platform/plan-requests?size=100');
      return unwrap(r).content;
    },
  });
}

export function useUpdatePlanRequestStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await http.post(`/platform/plan-requests/${id}/status`, { status });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['platform', 'plan-requests'] }),
  });
}

// --- Company trends -------------------------------------------------------
export interface MonthCount {
  label: string;
  count: number;
}

export interface CompanyTrends {
  onboardedByMonth: MonthCount[];
  active: number;
  trial: number;
  suspended: number;
  cancelled: number;
  onboardedThisMonth: number;
  deboarded: number;
}

export function useCompanyTrends() {
  return useQuery({
    queryKey: ['platform', 'company-trends'],
    queryFn: async () => unwrap(await http.get<ApiResponse<CompanyTrends>>('/platform/company-trends')),
  });
}
