import { Box, Stack, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import type { SvgIconComponent } from '@mui/icons-material';
import PeopleIcon from '@mui/icons-material/PeopleAltOutlined';
import EventNoteIcon from '@mui/icons-material/EventNoteOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTimeOutlined';
import ReceiptIcon from '@mui/icons-material/ReceiptLongOutlined';
import SupportIcon from '@mui/icons-material/SupportAgentOutlined';
import BarChartIcon from '@mui/icons-material/BarChartOutlined';
import { WidgetCard } from './WidgetCard';
import { useHasAnyRole } from '@/features/auth/useRoles';

interface Link {
  label: string;
  to: string;
  icon: SvgIconComponent;
  roles?: string[];
}

const LINKS: Link[] = [
  { label: 'Employees', to: '/employees', icon: PeopleIcon },
  { label: 'Apply leave', to: '/leave', icon: EventNoteIcon },
  { label: 'Attendance', to: '/attendance', icon: AccessTimeIcon },
  { label: 'Expenses', to: '/expense', icon: ReceiptIcon },
  { label: 'Help desk', to: '/helpdesk', icon: SupportIcon },
  { label: 'Reports', to: '/reports', icon: BarChartIcon, roles: ['COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'FINANCE_MANAGER', 'DEPARTMENT_MANAGER'] },
];

export function QuickLinksWidget() {
  const navigate = useNavigate();
  const hasAnyRole = useHasAnyRole();
  const links = LINKS.filter((l) => !l.roles || hasAnyRole(...l.roles));

  return (
    <WidgetCard title="Quick links">
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
        {links.map((l) => {
          const Icon = l.icon;
          return (
            <Stack
              key={l.to}
              direction="row"
              spacing={1.25}
              alignItems="center"
              onClick={() => navigate(l.to)}
              sx={{
                p: 1.5,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                cursor: 'pointer',
                transition: 'border-color 120ms, background-color 120ms',
                '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' },
              }}
            >
              <Icon fontSize="small" color="primary" />
              <Typography variant="body2" fontWeight={600}>
                {l.label}
              </Typography>
            </Stack>
          );
        })}
      </Box>
    </WidgetCard>
  );
}
