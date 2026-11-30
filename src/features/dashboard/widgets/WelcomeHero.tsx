import { Box, Button, Chip, Stack, Typography } from '@mui/material';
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
  const user = useAuthStore((s) => s.user);
  const pending = home?.pendingLeaveApprovals ?? 0;

  const lastLogin = home?.lastLoginAt
    ? new Date(home.lastLoginAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
    : null;

  return (
    <Box
      sx={{
        borderRadius: 3,
        p: { xs: 3, md: 3.5 },
        color: '#fff',
        background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 45%, #4f46e5 100%)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* subtle corner glow — one quiet decorative moment */}
      <Box
        sx={{
          position: 'absolute',
          top: -60,
          right: -40,
          width: 180,
          height: 180,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,255,255,0.18), transparent 70%)',
        }}
      />
      <Stack spacing={2} sx={{ position: 'relative' }}>
        <Box>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>
            {greeting()},
          </Typography>
          <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: '-0.02em' }}>
            {user?.firstName} {user?.lastName}
          </Typography>
          <Stack direction="row" spacing={1} mt={1} alignItems="center" flexWrap="wrap">
            {home?.employeeCode && (
              <Chip
                size="small"
                label={`Emp ${home.employeeCode}`}
                sx={{ bgcolor: 'rgba(255,255,255,0.16)', color: '#fff', fontWeight: 600 }}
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
          onClick={() => navigate('/leave')}
          endIcon={<ArrowForwardIcon />}
          sx={{
            alignSelf: 'flex-start',
            bgcolor: 'rgba(255,255,255,0.14)',
            color: '#fff',
            textTransform: 'none',
            px: 2,
            '&:hover': { bgcolor: 'rgba(255,255,255,0.24)' },
          }}
        >
          {pending > 0 ? `${pending} pending action${pending > 1 ? 's' : ''}` : 'View pending actions'}
        </Button>
      </Stack>
    </Box>
  );
}
