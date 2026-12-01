import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';

const API_BASE = `${import.meta.env.VITE_API_BASE_URL ?? ''}/api`;

export type BrandingKind = 'logo' | 'favicon' | 'login-bg' | 'print-header' | 'print-footer';

/**
 * The company slug implied by the current URL — a subdomain such as
 * demo-corp.rhr.com or demo-corp.localhost, or a ?company=demo-corp query param.
 * Null if none.
 */
export function companySlugFromUrl(): string | null {
  const q = new URLSearchParams(window.location.search).get('company');
  if (q) return q.trim().toLowerCase();

  const host = window.location.hostname;
  if (/^(\d+\.){3}\d+$/.test(host) || host === 'localhost') return null; // IP or bare localhost
  const parts = host.split('.');
  const reserved = new Set(['www', 'app', 'localhost']);
  if (parts.length < 2 || reserved.has(parts[0])) return null;

  // <slug>.localhost (dev) or <slug>.domain.tld (prod); a bare domain (rhr.com) is not a slug.
  const isLocalhostSub = parts[parts.length - 1] === 'localhost';
  if (isLocalhostSub || parts.length >= 3) {
    return parts[0].toLowerCase();
  }
  return null;
}

/** Public URL for a company's branding image (served unauthenticated by slug). */
export function brandingImageUrl(slug: string, kind: BrandingKind, version?: string | number): string {
  const v = version ? `?v=${encodeURIComponent(String(version))}` : '';
  return `${API_BASE}/public/branding/${encodeURIComponent(slug)}/${kind}${v}`;
}

export interface Branding {
  loginBgMode: 'DEFAULT' | 'IMAGE' | 'COLOR';
  loginBgColor: string | null;
  themeColor: string | null;
  printHeaderLeft: string | null;
  printHeaderCenter: string | null;
  printHeaderRight: string | null;
  printFooterLeft: string | null;
  printFooterCenter: string | null;
  printFooterRight: string | null;
  hasLogo: boolean;
  hasFavicon: boolean;
  hasLoginBgImage: boolean;
  hasPrintHeaderImage: boolean;
  hasPrintFooterImage: boolean;
}

export interface PublicBranding {
  companyName: string;
  loginBgMode: 'DEFAULT' | 'IMAGE' | 'COLOR';
  loginBgColor: string | null;
  themeColor: string | null;
  hasLogo: boolean;
  hasFavicon: boolean;
  hasLoginBgImage: boolean;
}

const brandingKey = ['company', 'branding'] as const;

/** Invalidate both the admin view and the public (theme/logo) branding so changes reflect instantly. */
function invalidateBranding(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: brandingKey });
  qc.invalidateQueries({ queryKey: ['public', 'branding'] });
}

export function useBranding() {
  return useQuery({
    queryKey: brandingKey,
    queryFn: async () => unwrap(await http.get<ApiResponse<Branding>>('/company/branding')),
  });
}

export interface BrandingMeta {
  loginBgMode: string;
  loginBgColor?: string | null;
  themeColor?: string | null;
  printHeaderLeft?: string | null;
  printHeaderCenter?: string | null;
  printHeaderRight?: string | null;
  printFooterLeft?: string | null;
  printFooterCenter?: string | null;
  printFooterRight?: string | null;
}

export function useUpdateBrandingMeta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: BrandingMeta) =>
      unwrap(await http.put<ApiResponse<Branding>>('/company/branding', payload)),
    onSuccess: () => invalidateBranding(qc),
  });
}

export function useUploadBrandingImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ kind, file }: { kind: BrandingKind; file: File }) => {
      const form = new FormData();
      form.append('file', file);
      return unwrap(await http.post<ApiResponse<Branding>>(`/company/branding/${kind}`, form));
    },
    onSuccess: () => invalidateBranding(qc),
  });
}

export function useClearBrandingImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (kind: BrandingKind) =>
      unwrap(await http.delete<ApiResponse<Branding>>(`/company/branding/${kind}`)),
    onSuccess: () => invalidateBranding(qc),
  });
}

/** Public login branding by slug (used pre-auth on the login page + for the app logo). */
export function usePublicBranding(slug?: string | null) {
  return useQuery({
    enabled: Boolean(slug),
    queryKey: ['public', 'branding', slug],
    queryFn: async () =>
      unwrap(await http.get<ApiResponse<PublicBranding | null>>(`/public/branding?slug=${encodeURIComponent(slug!)}`)),
    staleTime: 60_000,
  });
}
