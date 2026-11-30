import { Avatar, Box, Stack, Typography } from '@mui/material';
import { WidgetCard } from './WidgetCard';
import type { HomeData } from '../dashboardApi';

const initials = (name: string) =>
  name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export function NewJoinersWidget({ home }: { home?: HomeData }) {
  const hires = home?.newHires ?? [];

  return (
    <WidgetCard title="New joiners this month">
      {hires.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No new joiners this month yet.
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
              key={p.name}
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
