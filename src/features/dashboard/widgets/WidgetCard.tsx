import type { ReactNode } from 'react';
import { Box, Paper, Stack, Typography } from '@mui/material';

interface Props {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  dense?: boolean;
}

/** Quiet card shell for secondary dashboard widgets — hairline border, no shadow. */
export function WidgetCard({ title, action, children, dense }: Props) {
  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ px: 2.5, pt: 2, pb: dense ? 1 : 1.5 }}
      >
        <Typography variant="subtitle1" fontWeight={700}>
          {title}
        </Typography>
        {action}
      </Stack>
      <Box sx={{ px: 2.5, pb: 2.5 }}>{children}</Box>
    </Paper>
  );
}
