import type { ReactNode } from 'react';
import { Box, Link, Paper, Stack, Typography } from '@mui/material';
import HelpIcon from '@mui/icons-material/HelpOutlineRounded';
import rhrLogo from '@/assets/rhr-logo-trimmed.png';
import {
  companySlugFromUrl,
  usePublicBranding,
  brandingImageUrl,
} from '@/features/branding/brandingApi';
import BoltIcon from '@mui/icons-material/BoltOutlined';
import ShieldIcon from '@mui/icons-material/VerifiedUserOutlined';
import DevicesIcon from '@mui/icons-material/DevicesOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUpOutlined';

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

const FEATURES = [
  {
    icon: BoltIcon,
    title: 'All-in-one HR',
    desc: 'Attendance, leave, payroll, recruitment and more — one connected platform.',
  },
  {
    icon: ShieldIcon,
    title: 'Secure by design',
    desc: 'Multi-company isolation, granular roles and two-factor authentication.',
  },
  {
    icon: DevicesIcon,
    title: 'Employee self-service',
    desc: 'Punch in, apply for leave and view payslips from any device.',
  },
  {
    icon: TrendingUpIcon,
    title: 'Built to scale',
    desc: 'From a handful of people to thousands, without changing tools.',
  },
];

/** Sign-in-side layout: feature highlights on the left, a form card on the right. */
export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  const slug = companySlugFromUrl();
  const branding = usePublicBranding(slug).data;

  const logoSrc = branding?.hasLogo && slug ? brandingImageUrl(slug, 'logo') : rhrLogo;
  const defaultBg = 'radial-gradient(ellipse at 50% 0%, hsl(220,35%,97%), hsl(220,20%,92%))';
  const isImage = branding?.loginBgMode === 'IMAGE' && branding.hasLoginBgImage && Boolean(slug);
  const background = isImage
    ? defaultBg // base behind the blurred image layer
    : branding?.loginBgMode === 'COLOR' && branding.loginBgColor
      ? branding.loginBgColor
      : defaultBg;

  return (
    <Box
      sx={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 2, md: 4 },
        overflow: 'hidden',
        background,
      }}
    >
      {isImage && slug && (
        <>
          {/* Blurred background image */}
          <Box
            sx={{
              position: 'absolute',
              inset: -24,
              zIndex: 0,
              backgroundImage: `url("${brandingImageUrl(slug, 'login-bg')}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              filter: 'blur(1px)',
              transform: 'scale(1.06)',
            }}
          />
          {/* Light scrim so the text + form stay readable */}
          <Box sx={{ position: 'absolute', inset: 0, zIndex: 0, bgcolor: 'rgba(255,255,255,0.5)' }} />
        </>
      )}

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={{ xs: 4, md: 8 }}
        alignItems="center"
        sx={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 1100 }}
      >
        {/* Left — brand + features */}
        <Box sx={{ flex: 1, display: { xs: 'none', md: 'block' } }}>
          <Box
            component="img"
            src={logoSrc}
            alt={branding?.companyName ?? 'RHR HRMS'}
            sx={{ height: 56, width: 'auto', objectFit: 'contain', mb: 5 }}
          />
          <Stack spacing={3.5}>
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <Stack key={f.title} direction="row" spacing={2}>
                  <Icon sx={{ color: 'primary.main', mt: 0.25 }} />
                  <Box>
                    <Typography variant="subtitle1" fontWeight={700}>
                      {f.title}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ maxWidth: 360, color: '#000', textShadow: '0 0 8px rgba(255,255,255,0.75)' }}
                    >
                      {f.desc}
                    </Typography>
                  </Box>
                </Stack>
              );
            })}
          </Stack>
        </Box>

        {/* Right — form card */}
        <Paper
          elevation={0}
          sx={{
            width: '100%',
            maxWidth: 450,
            p: { xs: 3, sm: 4.5 },
            borderRadius: 3,
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: '0 8px 30px rgba(15, 23, 42, 0.08)',
          }}
        >
          <Typography variant="h5" fontWeight={800} sx={{ fontSize: 30, mb: subtitle ? 0.5 : 2.5 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary" mb={2.5}>
              {subtitle}
            </Typography>
          )}
          {children}
          <Stack spacing={0.5} alignItems="center" sx={{ mt: 2.5 }}>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <HelpIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">
                Need help?{' '}
                <Link href="mailto:rhrplatform@gmail.com?subject=RHR%20Help%20%26%20support" underline="hover">
                  Contact support
                </Link>
              </Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Support mail:{' '}
              <Link href="mailto:rhrplatform@gmail.com" underline="hover">
                rhrplatform@gmail.com
              </Link>
            </Typography>
          </Stack>
        </Paper>
      </Stack>
    </Box>
  );
}
