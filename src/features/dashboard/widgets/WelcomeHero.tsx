import { Box, Button, Chip, Stack, Typography, useTheme } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForwardRounded';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import type { HomeData } from '../dashboardApi';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function WelcomeHero({ home }: { home?: HomeData }) {
  const navigate = useNavigate();
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const pending = home?.pendingLeaveApprovals ?? 0;

  const lastLogin = home?.lastLoginAt
    ? new Date(home.lastLoginAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    : null;

  return (
    <Box
      sx={{
        borderRadius: 3,
        px: { xs: 2.5, md: 3 },
        py: { xs: 2, md: 2 },
        color: '#fff',
        background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: -70,
          right: -30,
          width: 160,
          height: 160,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,255,255,0.16), transparent 70%)',
        }}
      />
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="space-between"
        spacing={1.5}
        sx={{ position: 'relative' }}
      >
        <Box>
          <Typography variant="h6" fontWeight={800} sx={{ letterSpacing: '-0.01em', lineHeight: 1.2 }}>
            {greeting()}, {user?.firstName}
          </Typography>
          <Stack direction="row" spacing={1} mt={0.5} alignItems="center" flexWrap="wrap" useFlexGap>
            {home?.employeeCode && (
              <Chip
                size="small"
                label={`Emp ${home.employeeCode}`}
                sx={{ height: 20, bgcolor: 'rgba(255,255,255,0.16)', color: '#fff', fontWeight: 600 }}
              />
            )}
            {lastLogin && (
              <Typography variant="caption" sx={{ opacity: 0.8 }}>
                Last login {lastLogin}
              </Typography>
            )}
          </Stack>
        </Box>

        <Button
          size="small"
          onClick={() => navigate('/leave')}
          endIcon={<ArrowForwardIcon />}
          sx={{
            flexShrink: 0,
            bgcolor: 'rgba(255,255,255,0.14)',
            color: '#fff',
            textTransform: 'none',
            px: 1.75,
            '&:hover': { bgcolor: 'rgba(255,255,255,0.26)' },
          }}
        >
          {pending > 0 ? `${pending} pending action${pending > 1 ? 's' : ''}` : 'View pending actions'}
        </Button>
      </Stack>
    </Box>
  );
}
