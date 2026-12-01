import {
  Box,
  Button,
  Chip,
  Link,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useState } from 'react';
import { useMySupport, useDownloadSupportDocument, type SupportRequest } from './supportApi';
import { SupportDialog } from './SupportDialog';

const STATUS_COLOR: Record<SupportRequest['status'], 'warning' | 'info' | 'success' | 'default'> = {
  OPEN: 'warning',
  IN_PROGRESS: 'info',
  RESOLVED: 'success',
  CLOSED: 'default',
};

/** A company's support requests raised to the RHR platform (tracked in the Helpdesk tab). */
export function MySupportRequests() {
  const { data } = useMySupport();
  const download = useDownloadSupportDocument('own');
  const [open, setOpen] = useState(false);
  const requests = data ?? [];

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 2 }}>
        <Box>
          <Typography variant="subtitle1" fontWeight={700}>
            Support requests to RHR
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Queries you've raised to the platform team
          </Typography>
        </Box>
        <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
          New request
        </Button>
      </Stack>

      {requests.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ px: 2, pb: 2 }}>
          No support requests raised yet.
        </Typography>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Title</TableCell>
              <TableCell>Document</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Response</TableCell>
              <TableCell>Raised</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {requests.map((r) => (
              <TableRow key={r.id} hover>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {r.title}
                  </Typography>
                  {r.description && (
                    <Typography variant="caption" color="text.secondary">
                      {r.description}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  {r.hasDocument ? (
                    <Link
                      component="button"
                      type="button"
                      onClick={() => download.mutate({ id: r.id, name: r.documentName })}
                    >
                      Download
                    </Link>
                  ) : r.documentUrl ? (
                    <Link href={r.documentUrl} target="_blank" rel="noopener">
                      View
                    </Link>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell>
                  <Chip size="small" variant="outlined" label={r.status.replace('_', ' ')} color={STATUS_COLOR[r.status]} />
                </TableCell>
                <TableCell>{r.response ?? '—'}</TableCell>
                <TableCell>{new Date(r.createdAt).toLocaleDateString('en-IN')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <SupportDialog open={open} onClose={() => setOpen(false)} />
    </Paper>
  );
}
