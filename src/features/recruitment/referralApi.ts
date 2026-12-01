import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http, unwrap } from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Referral, ReferralPosition, ReferralStatus } from '@/types/recruitment';

export const referralKeys = {
  all: ['referrals'] as const,
  positions: ['referrals', 'positions'] as const,
  mine: ['referrals', 'mine'] as const,
  received: (jobPostingId?: string) => ['referrals', 'received', jobPostingId ?? 'ALL'] as const,
};

/** Open positions available for referral (all employees). */
export function useReferralPositions() {
  return useQuery({
    queryKey: referralKeys.positions,
    queryFn: async () =>
      unwrap(await http.get<ApiResponse<ReferralPosition[]>>('/referrals/positions')),
  });
}

/** The current employee's own referrals. */
export function useMyReferrals() {
  return useQuery({
    queryKey: referralKeys.mine,
    queryFn: async () => unwrap(await http.get<ApiResponse<Referral[]>>('/referrals/me')),
  });
}

/** Hiring team: every referral, optionally filtered by position. */
export function useReceivedReferrals(jobPostingId?: string, enabled = true) {
  return useQuery({
    enabled,
    queryKey: referralKeys.received(jobPostingId),
    queryFn: async () => {
      const qs = jobPostingId ? `?jobPostingId=${jobPostingId}` : '';
      return unwrap(await http.get<ApiResponse<Referral[]>>(`/referrals${qs}`));
    },
  });
}

export interface ReferralInput {
  jobPostingId: string;
  candidateName: string;
  candidateEmail?: string;
  candidatePhone?: string;
  relationship?: string;
  yearsExperience?: number | null;
  notes?: string;
  resume?: File | null;
}

export function useCreateReferral() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ReferralInput) => {
      const form = new FormData();
      form.append('jobPostingId', input.jobPostingId);
      form.append('candidateName', input.candidateName);
      if (input.candidateEmail) form.append('candidateEmail', input.candidateEmail);
      if (input.candidatePhone) form.append('candidatePhone', input.candidatePhone);
      if (input.relationship) form.append('relationship', input.relationship);
      if (input.yearsExperience != null) form.append('yearsExperience', String(input.yearsExperience));
      if (input.notes) form.append('notes', input.notes);
      if (input.resume) form.append('resume', input.resume);
      return unwrap(await http.post<ApiResponse<Referral>>('/referrals', form));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: referralKeys.all }),
  });
}

export function useUpdateReferral(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Omit<ReferralInput, 'jobPostingId'>) => {
      const form = new FormData();
      form.append('candidateName', input.candidateName);
      if (input.candidateEmail) form.append('candidateEmail', input.candidateEmail);
      if (input.candidatePhone) form.append('candidatePhone', input.candidatePhone);
      if (input.relationship) form.append('relationship', input.relationship);
      if (input.yearsExperience != null) form.append('yearsExperience', String(input.yearsExperience));
      if (input.notes) form.append('notes', input.notes);
      if (input.resume) form.append('resume', input.resume);
      return unwrap(await http.put<ApiResponse<Referral>>(`/referrals/${id}`, form));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: referralKeys.all }),
  });
}

export function useUpdateReferralStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: ReferralStatus }) =>
      unwrap(await http.post<ApiResponse<Referral>>(`/referrals/${id}/status`, { status })),
    onSuccess: () => qc.invalidateQueries({ queryKey: referralKeys.all }),
  });
}

export function useDownloadReferralResume() {
  return useMutation({
    mutationFn: async (referral: { id: string; name: string }) => {
      const res = await http.get<Blob>(`/referrals/${referral.id}/resume`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = referral.name || 'resume';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    },
  });
}
