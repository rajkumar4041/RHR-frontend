import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Link,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { usePlatformSupport, useRespondSupport } from './platformApi';
import { useDownloadSupportDocument } from '@/features/support/supportApi';

const STATUS_COLOR: Record<string, 'warning' | 'info' | 'success' | 'default'> = {
  OPEN: 'warning',
  IN_PROGRESS: 'info',
  RESOLVED: 'success',
  CLOSED: 'default',
};

export function PlatformSupportPage() {
  const { data: support, isLoading } = usePlatformSupport();
  const respond = useRespondSupport();
  const download = useDownloadSupportDocument('platform');
  const items = support ?? [];

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Support requests</Typography>
        <Typography color="text.secondary">Queries raised by companies to the platform</Typography>
      </Box>

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
            <CircularProgress />
          </Box>
        ) : items.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography color="text.secondary">No support requests.</Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Company</TableCell>
                  <TableCell>Title</TableCell>
                  <TableCell>Document</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Raised</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((s) => (
                  <TableRow key={s.id} hover>
                    <TableCell>
                      <Typography variant="body2">{s.company}</Typography>
                      {s.companyEmail && (
                        <Link variant="caption" href={`mailto:${s.companyEmail}`} color="text.secondary">
                          {s.companyEmail}
                        </Link>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {s.title}
                      </Typography>
                      {s.description && (
                        <Typography variant="caption" color="text.secondary">
                          {s.description}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {s.hasDocument ? (
                        <Link
                          component="button"
                          type="button"
                          onClick={() => download.mutate({ id: s.id, name: s.documentName })}
                        >
                          Download
                        </Link>
                      ) : s.documentUrl ? (
                        <Link href={s.documentUrl} target="_blank" rel="noopener">
                          View
                        </Link>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        variant="outlined"
                        label={s.status.replace('_', ' ')}
                        color={STATUS_COLOR[s.status] ?? 'default'}
                      />
                    </TableCell>
                    <TableCell>{new Date(s.createdAt).toLocaleDateString('en-IN')}</TableCell>
                    <TableCell align="right">
                      {s.status === 'RESOLVED' || s.status === 'CLOSED' ? (
                        <Button
                          size="small"
                          color="warning"
                          disabled={respond.isPending}
                          onClick={() => respond.mutate({ id: s.id, status: 'OPEN' })}
                        >
                          Reopen
                        </Button>
                      ) : (
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          <Button
                            size="small"
                            disabled={respond.isPending}
                            onClick={() => respond.mutate({ id: s.id, status: 'IN_PROGRESS' })}
                          >
                            In progress
                          </Button>
                          <Button
                            size="small"
                            color="success"
                            disabled={respond.isPending}
                            onClick={() => respond.mutate({ id: s.id, status: 'RESOLVED' })}
                          >
                            Resolve
                          </Button>
                        </Stack>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Stack>
  );
}
