import { Avatar, Box, Button, Stack, Typography } from '@mui/material';
import CakeIcon from '@mui/icons-material/CakeOutlined';
import CelebrationIcon from '@mui/icons-material/CelebrationOutlined';
import { WidgetCard } from './WidgetCard';
import type { HomeData } from '../dashboardApi';

const initials = (name: string) =>
  name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export function PeopleWidget({ home }: { home?: HomeData }) {
  const birthdays = home?.birthdays ?? [];
  const anniversaries = home?.anniversaries ?? [];
  const empty = birthdays.length === 0 && anniversaries.length === 0;

  return (
    <WidgetCard title="Birthdays & anniversaries">
      {empty ? (
        <Typography variant="body2" color="text.secondary">
          Nothing to celebrate today — check back tomorrow.
        </Typography>
      ) : (
        <Stack spacing={1.5}>
          {birthdays.map((p) => (
            <Row
              key={`b-${p.name}`}
              name={p.name}
              sub="Birthday"
              icon={<CakeIcon fontSize="small" sx={{ color: '#db2777' }} />}
            />
          ))}
          {anniversaries.map((p) => (
            <Row
              key={`a-${p.name}`}
              name={p.name}
              sub={`${p.years} year${p.years > 1 ? 's' : ''} at the company`}
              icon={<CelebrationIcon fontSize="small" sx={{ color: '#d97706' }} />}
            />
          ))}
        </Stack>
      )}
    </WidgetCard>
  );
}

function Row({ name, sub, icon }: { name: string; sub: string; icon: React.ReactNode }) {
  return (
    <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main', fontSize: 13 }}>
          {initials(name)}
        </Avatar>
        <Box>
          <Typography variant="body2" fontWeight={600}>
            {name}
          </Typography>
          <Stack direction="row" spacing={0.5} alignItems="center" color="text.secondary">
            {icon}
            <Typography variant="caption">{sub}</Typography>
          </Stack>
        </Box>
      </Stack>
      <Button size="small" sx={{ textTransform: 'none' }}>
        Wish
      </Button>
    </Stack>
  );
}
