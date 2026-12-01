import { useEffect, useState } from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Avatar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/LogoutOutlined';
import PersonIcon from '@mui/icons-material/PersonOutlineOutlined';
import DarkModeIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeIcon from '@mui/icons-material/LightModeOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVertRounded';
import HelpIcon from '@mui/icons-material/HelpOutlineRounded';
import { SupportDialog } from '@/features/support/SupportDialog';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { useQueryClient } from '@tanstack/react-query';
import { visibleNav } from '@/app/navConfig';
import { NotificationBell } from '@/features/notifications/NotificationBell';
import { usePublicBranding, brandingImageUrl } from '@/features/branding/brandingApi';
import rhrLogo from '@/assets/rhr-logo-trimmed.png';

const DRAWER_WIDTH = 256;

export function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const mode = useUiStore((s) => s.mode);
  const toggleMode = useUiStore((s) => s.toggleMode);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [supportOpen, setSupportOpen] = useState(false);

  // Company white-label: use their logo + favicon when configured.
  const slug = user?.companySlug ?? null;
  const branding = usePublicBranding(slug).data;
  const logoSrc = branding?.hasLogo && slug ? brandingImageUrl(slug, 'logo') : rhrLogo;

  useEffect(() => {
    if (branding?.hasFavicon && slug) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = brandingImageUrl(slug, 'favicon');
    }
  }, [branding?.hasFavicon, slug]);

  const roles = user?.roles ?? [];
  // Employees raise queries via the Helpdesk; everyone else uses Help & support.
  const isEmployeeOnly = roles.length > 0 && roles.every((r) => r === 'EMPLOYEE');
  const openHelp = () => {
    setAnchorEl(null);
    setMobileOpen(false);
    if (isEmployeeOnly) navigate('/helpdesk');
    else setSupportOpen(true);
  };
  const nav = visibleNav(roles);
  // Active item = longest matching path, so /platform/companies highlights Companies, not Home.
  const activeTo = nav
    .map((n) => n.to)
    .filter((to) =>
      to === '/' ? location.pathname === '/' : location.pathname === to || location.pathname.startsWith(to + '/'),
    )
    .sort((a, b) => b.length - a.length)[0];
  const initials = user ? `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase() : '?';
  const prettyRole = roles[0]
    ? roles[0].replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
    : 'User';

  const pageTitle =
    nav.find((n) => (n.to === '/' ? location.pathname === '/' : location.pathname.startsWith(n.to)))?.label ??
    (location.pathname.slice(1).replace(/\b\w/g, (c) => c.toUpperCase()) || 'Home');

  const handleLogout = () => {
    clear();
    queryClient.clear();
    navigate('/login', { replace: true });
  };

  const drawerContent = (
    <Stack sx={{ height: '100%' }}>
      <Toolbar sx={{ px: 3 }}>
        <Box
          component="img"
          src={logoSrc}
          alt="RHR HRMS"
          sx={{ height: 30, width: 'auto', objectFit: 'contain' }}
        />
      </Toolbar>
      <Divider />
      <List sx={{ px: 1.5, py: 1.5, flex: 1, overflowY: 'auto' }}>
        {nav.map((item) => {
          const selected = item.to === activeTo;
          const Icon = item.icon;
          return (
            <ListItemButton
              key={item.to}
              component={RouterLink}
              to={item.to}
              selected={selected}
              onClick={() => setMobileOpen(false)}
              sx={{ mb: 0.5 }}
            >
              <ListItemIcon sx={{ minWidth: 38 }}>
                <Icon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: 600, variant: 'body2' }} />
              {item.upcoming && <Chip label="soon" size="small" variant="outlined" />}
            </ListItemButton>
          );
        })}
      </List>
      {/* Pinned just above the user card */}
      <List sx={{ px: 1.5, pb: 0.5 }}>
        <ListItemButton onClick={openHelp}>
          <ListItemIcon sx={{ minWidth: 38 }}>
            <HelpIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Help &amp; support" primaryTypographyProps={{ fontWeight: 600, variant: 'body2' }} />
        </ListItemButton>
      </List>
      <Divider />
      {/* User card at the bottom of the sidebar */}
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ p: 1.5 }}>
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.5}
          onClick={() => navigate('/profile')}
          sx={{
            minWidth: 0,
            flex: 1,
            cursor: 'pointer',
            borderRadius: 1,
            p: 0.5,
            m: -0.5,
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          <Avatar sx={{ bgcolor: 'primary.main', width: 38, height: 38, fontSize: 14 }}>{initials}</Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={700} noWrap>
              {user?.firstName} {user?.lastName}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {prettyRole}
            </Typography>
          </Box>
        </Stack>
        <IconButton size="small" onClick={(e) => setAnchorEl(e.currentTarget)}>
          <MoreVertIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Stack>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.default',
        }}
      >
        <Toolbar>
          <IconButton edge="start" onClick={() => setMobileOpen((o) => !o)} sx={{ mr: 1, display: { md: 'none' } }}>
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" fontWeight={700} sx={{ flexGrow: 1 }}>
            {pageTitle}
          </Typography>
          <Tooltip title="Help &amp; support">
            <IconButton onClick={openHelp}>
              <HelpIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={mode === 'light' ? 'Dark mode' : 'Light mode'}>
            <IconButton onClick={toggleMode}>
              {mode === 'light' ? <DarkModeIcon fontSize="small" /> : <LightModeIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
          <NotificationBell />
          <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} size="small" sx={{ ml: 0.5 }}>
            <Avatar sx={{ bgcolor: 'primary.main', width: 34, height: 34, fontSize: 13 }}>{initials}</Avatar>
          </IconButton>
        </Toolbar>
      </AppBar>

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
        <Box sx={{ px: 2, py: 1.25, minWidth: 220 }}>
          <Typography variant="subtitle2">
            {user?.firstName} {user?.lastName}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {user?.email}
          </Typography>
          <Stack direction="row" spacing={0.5} mt={1} flexWrap="wrap" useFlexGap>
            {roles.length > 0 ? (
              roles.map((r) => (
                <Chip
                  key={r}
                  label={r.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}
                  size="small"
                  color="primary"
                  variant="outlined"
                />
              ))
            ) : (
              <Chip label="No role" size="small" variant="outlined" />
            )}
          </Stack>
        </Box>
        <Divider />
        <MenuItem component={RouterLink} to="/profile" onClick={() => setAnchorEl(null)}>
          <ListItemIcon>
            <PersonIcon fontSize="small" />
          </ListItemIcon>
          Profile
        </MenuItem>
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>

      <SupportDialog open={supportOpen} onClose={() => setSupportOpen(false)} />

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              width: DRAWER_WIDTH,
              boxSizing: 'border-box',
              borderRight: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
            },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box component="main" sx={{ flexGrow: 1, width: { md: `calc(100% - ${DRAWER_WIDTH}px)` } }}>
        <Toolbar />
        <Box sx={{ p: { xs: 2, md: 3.5 } }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
