import { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Menu,
  MenuItem,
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
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import { usePlatformTenants, useSetTenantStatus, type TenantStatus } from './platformApi';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CopyButton } from '@/components/CopyButton';
import type { TenantSummary } from '@/types/platform';

const STATUS_COLOR: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
  ACTIVE: 'success',
  TRIAL: 'warning',
  SUSPENDED: 'error',
  CANCELLED: 'default',
};

const ALL_STATUSES: TenantStatus[] = ['TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED'];

// What changing to each status means for the company, so the confirmation can say it plainly.
const TRANSITION: Record<TenantStatus, { verb: string; detail: string; destructive: boolean }> = {
  TRIAL: { verb: 'Move to trial', detail: 'Their subscription returns to trialing.', destructive: false },
  ACTIVE: { verb: 'Activate', detail: 'Their subscription becomes active.', destructive: false },
  SUSPENDED: {
    verb: 'Suspend',
    detail: 'Their users lose access until you reactivate them.',
    destructive: true,
  },
  CANCELLED: {
    verb: 'Cancel',
    detail: 'Their subscription is cancelled and access ends.',
    destructive: true,
  },
};

export function PlatformCompaniesPage() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const { data, isLoading } = usePlatformTenants(page, size);
  const setStatus = useSetTenantStatus();

  const [menu, setMenu] = useState<{ anchor: HTMLElement; tenant: TenantSummary } | null>(null);
  const [pending, setPending] = useState<{ tenant: TenantSummary; status: TenantStatus } | null>(null);

  const t = pending && TRANSITION[pending.status];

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
                    <TableCell>Email</TableCell>
                    <TableCell>Plan</TableCell>
                    <TableCell align="right">Employees</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Registered</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.content.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell>{row.companyName}</TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center">
                          <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                            {row.slug}
                          </Typography>
                          <CopyButton value={row.slug} label="Copy slug" />
                        </Stack>
                      </TableCell>
                      <TableCell>
                        {row.email ? (
                          <Stack direction="row" alignItems="center">
                            <span>{row.email}</span>
                            <CopyButton value={row.email} label="Copy email" />
                          </Stack>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell>{row.planCode ?? '—'}</TableCell>
                      <TableCell align="right">{row.employeeCount}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={row.status}
                          color={STATUS_COLOR[row.status] ?? 'default'}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>{new Date(row.createdAt).toLocaleDateString('en-IN')}</TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          endIcon={<KeyboardArrowDownIcon />}
                          disabled={setStatus.isPending}
                          onClick={(e) => setMenu({ anchor: e.currentTarget, tenant: row })}
                        >
                          Change status
                        </Button>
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

      <Menu anchorEl={menu?.anchor} open={Boolean(menu)} onClose={() => setMenu(null)}>
        {ALL_STATUSES.filter((s) => s !== menu?.tenant.status).map((s) => (
          <MenuItem
            key={s}
            onClick={() => {
              if (menu) setPending({ tenant: menu.tenant, status: s });
              setMenu(null);
            }}
          >
            {TRANSITION[s].verb}
          </MenuItem>
        ))}
      </Menu>

      <ConfirmDialog
        open={Boolean(pending)}
        title={t ? `${t.verb} company` : ''}
        message={
          pending && t
            ? `${t.verb} ${pending.tenant.companyName}? ${t.detail}`
            : ''
        }
        confirmLabel={t?.verb ?? 'Confirm'}
        destructive={t?.destructive ?? false}
        onCancel={() => setPending(null)}
        onConfirm={async () => {
          if (pending) await setStatus.mutateAsync({ id: pending.tenant.id, status: pending.status });
          setPending(null);
        }}
      />
    </Stack>
  );
}
