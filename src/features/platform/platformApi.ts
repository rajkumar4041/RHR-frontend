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

export function usePlatformMetrics() {
  return useQuery({
    queryKey: platformKeys.metrics,
    queryFn: async () => unwrap(await http.get<ApiResponse<PlatformMetrics>>('/platform/metrics')),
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

export function useSetTenantStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'suspend' | 'activate' }) =>
      unwrap(await http.post<ApiResponse<TenantSummary>>(`/platform/tenants/${id}/${action}`, {})),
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
export interface CompanyBilling {
  tenantId: string;
  company: string;
  slug: string;
  planCode: string | null;
  subscriptionStatus: string;
  latestInvoiceStatus: string;
  lastPaidAt: string | null;
  outstanding: number;
}

export interface Revenue {
  totalCollected: number;
  outstanding: number;
  mrr: number;
  arr: number;
  paidCompanies: number;
  unpaidCompanies: number;
  companies: CompanyBilling[];
}

export interface PlatformSupportItem {
  id: string;
  company: string;
  companySlug: string | null;
  title: string;
  description: string | null;
  documentUrl: string | null;
  status: string;
  response: string | null;
  createdAt: string;
}

export function useRevenue() {
  return useQuery({
    queryKey: ['platform', 'revenue'],
    queryFn: async () => unwrap(await http.get<ApiResponse<Revenue>>('/platform/revenue')),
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
