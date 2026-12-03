import { useState } from 'react';
import { Avatar, Box, CircularProgress, IconButton, Stack, Typography } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { WidgetCard } from './WidgetCard';
import { useNewJoiners } from '../dashboardApi';

const initials = (name: string) =>
  name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export function NewJoinersWidget() {
  const now = new Date();
  // 1-based month for the API.
  const [ym, setYm] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const { data, isLoading } = useNewJoiners(ym.year, ym.month);
  const hires = data ?? [];

  const shift = (delta: number) =>
    setYm(({ year, month }) => {
      const m = month - 1 + delta; // 0-based then shift
      return { year: year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 + 1 };
    });

  const label = new Date(ym.year, ym.month - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
  const isCurrent = ym.year === now.getFullYear() && ym.month === now.getMonth() + 1;

  return (
    <WidgetCard
      title="New joiners"
      action={
        <Stack direction="row" spacing={0.5} alignItems="center">
          <IconButton size="small" onClick={() => shift(-1)}>
            <ChevronLeftIcon fontSize="small" />
          </IconButton>
          <Typography variant="caption" sx={{ minWidth: 96, textAlign: 'center' }}>
            {label}
          </Typography>
          <IconButton size="small" disabled={isCurrent} onClick={() => shift(1)}>
            <ChevronRightIcon fontSize="small" />
          </IconButton>
        </Stack>
      }
    >
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
          <CircularProgress size={22} />
        </Box>
      ) : hires.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No one joined in {label}.
        </Typography>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' },
            gap: 1.5,
          }}
        >
          {hires.map((p) => (
            <Stack
              key={`${p.name}-${p.date}`}
              alignItems="center"
              spacing={0.75}
              sx={{ p: 1.5, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}
            >
              <Avatar sx={{ bgcolor: 'secondary.main', width: 44, height: 44 }}>{initials(p.name)}</Avatar>
              <Typography variant="body2" fontWeight={600} align="center" noWrap sx={{ maxWidth: '100%' }}>
                {p.name}
              </Typography>
              {p.date && (
                <Typography variant="caption" color="text.secondary">
                  Joined {new Date(p.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </Typography>
              )}
            </Stack>
          ))}
        </Box>
      )}
    </WidgetCard>
  );
}
