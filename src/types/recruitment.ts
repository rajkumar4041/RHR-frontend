export const JOB_STATUSES = ['OPEN', 'CLOSED'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const APPLICATION_STAGES = [
  'APPLIED',
  'SCREENING',
  'INTERVIEW',
  'OFFER',
  'HIRED',
  'REJECTED',
] as const;
export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

export interface JobPosting {
  id: string;
  title: string;
  departmentId: string | null;
  departmentName: string | null;
  description: string | null;
  mustHaveSkills: string | null;
  goodToKnow: string | null;
  roundsOfInterview: string | null;
  preferredCandidate: string | null;
  openings: number;
  status: JobStatus;
}

export interface JobPostingPayload {
  title: string;
  departmentId?: string | null;
  description?: string | null;
  mustHaveSkills?: string | null;
  goodToKnow?: string | null;
  roundsOfInterview?: string | null;
  preferredCandidate?: string | null;
  openings: number;
}

export const REFERRAL_STATUSES = [
  'SUBMITTED',
  'IN_REVIEW',
  'SHORTLISTED',
  'REJECTED',
  'HIRED',
] as const;
export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

export interface ReferralPosition {
  jobPostingId: string;
  title: string;
  departmentName: string | null;
  description: string | null;
  mustHaveSkills: string | null;
  goodToKnow: string | null;
  roundsOfInterview: string | null;
  preferredCandidate: string | null;
  openings: number;
  referralCount: number;
}

export interface Referral {
  id: string;
  jobPostingId: string;
  jobTitle: string;
  departmentName: string | null;
  referredByUserId: string;
  referrerName: string;
  candidateName: string;
  candidateEmail: string | null;
  candidatePhone: string | null;
  relationship: string | null;
  yearsExperience: number | null;
  notes: string | null;
  hasResume: boolean;
  resumeName: string | null;
  status: ReferralStatus;
  createdAt: string;
}

export interface Candidate {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  resumeUrl: string | null;
}

export interface CandidatePayload {
  fullName: string;
  email: string;
  phone?: string | null;
}

export interface Application {
  id: string;
  jobPostingId: string;
  candidateId: string;
  stage: ApplicationStage;
  notes: string | null;
}

export interface ApplicationPayload {
  jobPostingId: string;
  candidateId: string;
}

export interface ApplicationStagePayload {
  stage: ApplicationStage;
  notes?: string | null;
}
