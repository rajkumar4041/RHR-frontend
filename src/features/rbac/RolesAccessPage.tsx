import { useState } from 'react';
import { Box, Stack, Tab, Tabs, Typography } from '@mui/material';
import { UsersTab } from './UsersTab';
import { RolesTab } from './RolesTab';

const TABS = ['Users', 'Roles & permissions'];

export function RolesAccessPage() {
  const [tab, setTab] = useState(0);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Roles &amp; access</Typography>
        <Typography color="text.secondary">
          Assign roles to people and manage what each role can do
        </Typography>
      </Box>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        {TABS.map((t) => (
          <Tab key={t} label={t} />
        ))}
      </Tabs>

      <Box>
        {tab === 0 && <UsersTab />}
        {tab === 1 && <RolesTab />}
      </Box>
    </Stack>
  );
}
