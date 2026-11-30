import { useMemo, type ReactNode } from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { getTheme } from '@/theme/theme';
import { queryClient } from '@/lib/queryClient';
import { useUiStore } from '@/stores/uiStore';

export function AppProviders({ children }: { children: ReactNode }) {
  const mode = useUiStore((s) => s.mode);
  const theme = useMemo(() => getTheme(mode), [mode]);
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>{children}</BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
