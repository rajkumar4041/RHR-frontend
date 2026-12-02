export const EMPLOYMENT_STATUSES = [
  'ACTIVE',
  'ON_LEAVE',
  'SUSPENDED',
  'TERMINATED',
  'RESIGNED',
] as const;

export type EmploymentStatus = (typeof EMPLOYMENT_STATUSES)[number];

export interface Employee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  departmentId: string | null;
  designationId: string | null;
  reportingManagerId: string | null;
  dateOfJoining: string | null;
  dateOfBirth?: string | null;
  tenureYears?: number | null;
  employmentStatus: EmploymentStatus;
  grossSalary?: number | null;
  netSalary?: number | null;
  hasLogin?: boolean;
  isCompanyAdmin?: boolean;
  createdAt: string;
}

export interface EmployeePayload {
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  departmentId?: string | null;
  designationId?: string | null;
  reportingManagerId?: string | null;
  dateOfJoining?: string | null;
  employmentStatus?: EmploymentStatus;
  /** On create, provision a login and email a set-password link. */
  createLogin?: boolean;
}

export interface PageResult<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string | null;
  managerId: string | null;
  managerName: string | null;
}

export interface DepartmentMember {
  employeeId: string;
  name: string;
  employeeCode: string | null;
}

export interface Designation {
  id: string;
  title: string;
  code: string;
}
