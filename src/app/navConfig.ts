import DashboardIcon from '@mui/icons-material/SpaceDashboardOutlined';
import PeopleIcon from '@mui/icons-material/PeopleAltOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTimeOutlined';
import EventNoteIcon from '@mui/icons-material/EventNoteOutlined';
import PaymentsIcon from '@mui/icons-material/PaymentsOutlined';
import WorkIcon from '@mui/icons-material/WorkOutline';
import TrendingUpIcon from '@mui/icons-material/TrendingUpOutlined';
import ReceiptIcon from '@mui/icons-material/ReceiptLongOutlined';
import DevicesIcon from '@mui/icons-material/DevicesOutlined';
import SupportIcon from '@mui/icons-material/SupportAgentOutlined';
import CreditCardIcon from '@mui/icons-material/CreditCardOutlined';
import BarChartIcon from '@mui/icons-material/BarChartOutlined';
import ShieldIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import FolderIcon from '@mui/icons-material/FolderCopyOutlined';
import GroupAddIcon from '@mui/icons-material/GroupAddOutlined';
import AccountTreeIcon from '@mui/icons-material/AccountTreeOutlined';
import ApartmentIcon from '@mui/icons-material/ApartmentOutlined';
import type { SvgIconComponent } from '@mui/icons-material';

export interface NavItem {
  label: string;
  to: string;
  icon: SvgIconComponent;
  /** If set, only shown when the user has at least one of these roles. */
  roles?: string[];
  /** If set, hidden when the user has any of these roles (e.g. it lives elsewhere for them). */
  hideForRoles?: string[];
  /** Platform-owner item — shown only to the SUPER_ADMIN; hidden from company users. */
  platformOnly?: boolean;
  /** Module not yet implemented — routes to a "coming soon" placeholder. */
  upcoming?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Home', to: '/', icon: DashboardIcon },
  { label: 'Employees', to: '/employees', icon: PeopleIcon },
  {
    label: 'Departments',
    to: '/departments',
    icon: ApartmentIcon,
    roles: ['COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'RECRUITER'],
  },
  { label: 'Documents', to: '/documents', icon: FolderIcon },
  { label: 'Attendance', to: '/attendance', icon: AccessTimeIcon },
  { label: 'Leave', to: '/leave', icon: EventNoteIcon },
  { label: 'Payroll', to: '/payroll', icon: PaymentsIcon },
  { label: 'Recruitment', to: '/recruitment', icon: WorkIcon, roles: ['COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'RECRUITER'] },
  // Hiring roles get Refer + Referrals received as tabs inside Recruitment instead.
  { label: 'Refer', to: '/refer', icon: GroupAddIcon, hideForRoles: ['COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'RECRUITER'] },
  { label: 'Performance', to: '/performance', icon: TrendingUpIcon, upcoming: true },
  { label: 'My Team', to: '/my-team', icon: AccountTreeIcon },
  { label: 'Expenses', to: '/expense', icon: ReceiptIcon },
  { label: 'Assets', to: '/assets', icon: DevicesIcon },
  { label: 'Helpdesk', to: '/helpdesk', icon: SupportIcon },
  { label: 'Reports', to: '/reports', icon: BarChartIcon, roles: ['COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'FINANCE_MANAGER', 'DEPARTMENT_MANAGER'] },
  { label: 'Billing', to: '/billing', icon: CreditCardIcon, roles: ['COMPANY_ADMIN', 'FINANCE_MANAGER'] },
  {
    label: 'Roles & Access',
    to: '/roles-access',
    icon: ShieldIcon,
    roles: ['COMPANY_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'TEAM_LEADER'],
  },
  { label: 'Home', to: '/platform', icon: DashboardIcon, platformOnly: true },
  { label: 'Companies', to: '/platform/companies', icon: PeopleIcon, platformOnly: true },
  { label: 'Billing', to: '/platform/billing', icon: CreditCardIcon, platformOnly: true },
  { label: 'Support', to: '/platform/support', icon: SupportIcon, platformOnly: true },
];

/**
 * The platform owner (SUPER_ADMIN) manages the SaaS, not a single company — they
 * see only platform items. Company users never see platform items.
 */
export function visibleNav(roles: string[]): NavItem[] {
  const isPlatform = roles.includes('SUPER_ADMIN');
  return NAV_ITEMS.filter((item) => {
    if (item.platformOnly) return isPlatform;
    if (isPlatform) return false;
    if (item.hideForRoles && item.hideForRoles.some((r) => roles.includes(r))) return false;
    return !item.roles || item.roles.some((r) => roles.includes(r));
  });
}
