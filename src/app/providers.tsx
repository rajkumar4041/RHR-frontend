import { useMemo, type ReactNode } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { getTheme } from '@/theme/theme';
import { queryClient } from '@/lib/queryClient';
import { useUiStore } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';
import { companySlugFromUrl, usePublicBranding } from '@/features/branding/brandingApi';

/** Applies the company's theme colour (from the logged-in user, or the URL slug pre-login). */
function ThemedApp({ children }: { children: ReactNode }) {
  const mode = useUiStore((s) => s.mode);
  const slug = useAuthStore((s) => s.user?.companySlug) ?? companySlugFromUrl();
  const branding = usePublicBranding(slug).data;
  const theme = useMemo(() => getTheme(mode, branding?.themeColor), [mode, branding?.themeColor]);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>{children}</BrowserRouter>
    </ThemeProvider>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemedApp>{children}</ThemedApp>
    </QueryClientProvider>
  );
}
