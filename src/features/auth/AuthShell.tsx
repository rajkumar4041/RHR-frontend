import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircleOutlineRounded';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

const HIGHLIGHTS = [
  'Attendance, leave, payroll & more in one place',
  'Secure multi-company access with granular roles',
  'Employee self-service, from any device',
];

/**
 * Split sign-in layout: a branded panel on the left (hidden on small screens)
 * and the form on the right.
 */
export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex' }}>
      {/* Left — brand panel */}
      <Box
        sx={{
          flex: 1.1,
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 6,
          color: '#fff',
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4f46e5 100%)',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            top: -80,
            right: -60,
            width: 300,
            height: 300,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,255,255,0.14), transparent 70%)',
          }}
        />
        <Typography variant="h5" fontWeight={800} letterSpacing="-0.01em">
          RHR
          <Box component="span" sx={{ opacity: 0.7, fontWeight: 500 }}>
            {' '}
            HRMS
          </Box>
        </Typography>

        <Box sx={{ position: 'relative' }}>
          <Typography variant="h3" fontWeight={800} sx={{ letterSpacing: '-0.02em', lineHeight: 1.1 }}>
            Everything your people team needs.
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.85, mt: 2, maxWidth: 420 }}>
            One platform for attendance, leave, payroll, recruitment and more —
            built for growing companies.
          </Typography>
          <Stack spacing={1.5} mt={4}>
            {HIGHLIGHTS.map((h) => (
              <Stack key={h} direction="row" spacing={1.25} alignItems="center">
                <CheckCircleIcon sx={{ fontSize: 20, opacity: 0.9 }} />
                <Typography variant="body2" sx={{ opacity: 0.9 }}>
                  {h}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Box>

        <Typography variant="caption" sx={{ opacity: 0.6 }}>
          © {new Date().getFullYear()} RHR HRMS
        </Typography>
      </Box>

      {/* Right — form */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: { xs: 3, sm: 6 },
          bgcolor: 'background.default',
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 400 }}>
          <Typography
            variant="h5"
            fontWeight={800}
            color="primary.dark"
            sx={{ display: { md: 'none' }, mb: 2 }}
          >
            RHR HRMS
          </Typography>
          <Stack spacing={0.5} mb={3}>
            <Typography variant="h4" fontWeight={800} letterSpacing="-0.01em">
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Stack>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
