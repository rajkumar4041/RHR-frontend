import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from '@mui/material';
import { usePlatformTenants, useSetTenantStatus } from './platformApi';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import type { TenantSummary } from '@/types/platform';

const STATUS_COLOR: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
  ACTIVE: 'success',
  TRIAL: 'warning',
  SUSPENDED: 'error',
  CANCELLED: 'default',
};

export function PlatformCompaniesPage() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const { data, isLoading } = usePlatformTenants(page, size);
  const setStatus = useSetTenantStatus();
  const [toSuspend, setToSuspend] = useState<TenantSummary | null>(null);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Companies</Typography>
        <Typography color="text.secondary">Every company registered on the platform</Typography>
      </Box>

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
            <CircularProgress />
          </Box>
        ) : !data || data.content.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography color="text.secondary">No companies yet.</Typography>
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Company</TableCell>
                    <TableCell>Slug</TableCell>
                    <TableCell>Plan</TableCell>
                    <TableCell align="right">Employees</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Registered</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.content.map((t) => (
                    <TableRow key={t.id} hover>
                      <TableCell>{t.companyName}</TableCell>
                      <TableCell>{t.slug}</TableCell>
                      <TableCell>{t.planCode ?? '—'}</TableCell>
                      <TableCell align="right">{t.employeeCount}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={t.status}
                          color={STATUS_COLOR[t.status] ?? 'default'}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>{new Date(t.createdAt).toLocaleDateString('en-IN')}</TableCell>
                      <TableCell align="right">
                        {t.status === 'SUSPENDED' ? (
                          <Button
                            size="small"
                            color="success"
                            disabled={setStatus.isPending}
                            onClick={() => setStatus.mutate({ id: t.id, action: 'activate' })}
                          >
                            Activate
                          </Button>
                        ) : (
                          <Button
                            size="small"
                            color="error"
                            disabled={setStatus.isPending}
                            onClick={() => setToSuspend(t)}
                          >
                            Suspend
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={data.totalElements}
              page={page}
              rowsPerPage={size}
              onPageChange={(_, p) => setPage(p)}
              onRowsPerPageChange={(e) => {
                setSize(parseInt(e.target.value, 10));
                setPage(0);
              }}
              rowsPerPageOptions={[10, 20, 50]}
            />
          </>
        )}
      </Paper>

      <ConfirmDialog
        open={Boolean(toSuspend)}
        title="Suspend company"
        message={`Suspend ${toSuspend?.companyName}? Their users will lose access until you reactivate them.`}
        confirmLabel="Suspend"
        destructive
        onCancel={() => setToSuspend(null)}
        onConfirm={async () => {
          if (toSuspend) await setStatus.mutateAsync({ id: toSuspend.id, action: 'suspend' });
          setToSuspend(null);
        }}
      />
    </Stack>
  );
}
