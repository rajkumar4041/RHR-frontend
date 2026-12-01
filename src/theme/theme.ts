import { createTheme, type Theme } from '@mui/material/styles';

/**
 * RHR theme in the modern MUI-dashboard style. Supports light & dark modes;
 * calm surfaces, soft rounded corners, restrained indigo accent.
 */
export function getTheme(mode: 'light' | 'dark', primaryColor?: string | null): Theme {
  const isLight = mode === 'light';
  // A company theme colour overrides the default indigo; MUI derives dark/light shades.
  const primary = primaryColor
    ? { main: primaryColor }
    : { main: '#4f46e5', dark: '#4338ca', light: '#6366f1' };
  return createTheme({
    palette: {
      mode,
      primary,
      secondary: { main: '#0ea5e9' },
      success: { main: '#16a34a' },
      warning: { main: '#d97706' },
      error: { main: '#dc2626' },
      background: isLight
        ? { default: '#f6f7fb', paper: '#ffffff' }
        : { default: '#0b1020', paper: '#111728' },
      text: isLight
        ? { primary: '#1e293b', secondary: '#64748b' }
        : { primary: '#e7ebf5', secondary: '#94a3b8' },
      divider: isLight ? '#e6e8ef' : '#232a3d',
    },
    shape: { borderRadius: 4 },
    typography: {
      fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      h4: { fontWeight: 800, letterSpacing: '-0.01em' },
      h5: { fontWeight: 800, letterSpacing: '-0.01em' },
      h6: { fontWeight: 700 },
      subtitle1: { fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { borderRadius: 10 } },
      },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiAppBar: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            '&.Mui-selected': {
              backgroundColor: isLight ? 'rgba(79,70,229,0.1)' : 'rgba(99,102,241,0.18)',
              color: isLight ? '#4338ca' : '#c7d2fe',
              '& .MuiListItemIcon-root': { color: isLight ? '#4338ca' : '#c7d2fe' },
              '&:hover': { backgroundColor: isLight ? 'rgba(79,70,229,0.14)' : 'rgba(99,102,241,0.24)' },
            },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: { fontWeight: 700, color: isLight ? '#475569' : '#94a3b8' },
        },
      },
    },
  });
}
