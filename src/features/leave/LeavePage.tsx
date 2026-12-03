import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import { SearchSelect } from '@/components/SearchSelect';
import { humanize } from '@/lib/humanize';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import { useDecideLeave, useLeaveRequests, useLeaveTypes } from './leaveApi';
import { ApplyLeaveDialog } from './ApplyLeaveDialog';
import { LeaveTypeFormDialog } from './LeaveTypeFormDialog';
import { LEAVE_STATUSES, type LeaveStatus, type LeaveType } from '@/types/leave';
import { useHasAnyRole } from '@/features/auth/useRoles';

const STATUS_COLOR: Record<LeaveStatus, 'success' | 'warning' | 'error' | 'default'> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'error',
  CANCELLED: 'default',
};

export function LeavePage() {
  const hasAnyRole = useHasAnyRole();
  const canDecide = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'TEAM_LEADER');
  const canManageTypes = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE');

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [status, setStatus] = useState('');
  const [applyOpen, setApplyOpen] = useState(false);
  const [typeForm, setTypeForm] = useState<{ open: boolean; type: LeaveType | null }>({
    open: false,
    type: null,
  });

  const { data, isLoading, isError, refetch } = useLeaveRequests(page, size, status || undefined);
  const { data: types } = useLeaveTypes();
  const decide = useDecideLeave();

  const typeName = (id: string) => types?.find((t) => t.id === id)?.name ?? '—';

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Box>
          <Typography variant="h4">Leave</Typography>
          <Typography color="text.secondary">Applications and approvals</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setApplyOpen(true)}>
          Apply for leave
        </Button>
      </Stack>

      <Typography variant="subtitle1" fontWeight={700}>
        My leave status
      </Typography>
      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" spacing={2} sx={{ p: 2 }}>
          <SearchSelect
            size="small"
            label="Status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: 180 }}
            options={[
              { value: '', label: 'All statuses' },
              ...LEAVE_STATUSES.map((s) => ({ value: s, label: humanize(s) })),
            ]}
          />
        </Stack>

        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
            <CircularProgress />
          </Box>
        ) : isError ? (
          <Box sx={{ p: 3 }}>
            <Alert severity="error" action={<Button onClick={() => refetch()}>Retry</Button>}>
              Failed to load leave requests.
            </Alert>
          </Box>
        ) : !data || data.content.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography variant="h6">No leave requests</Typography>
            <Typography color="text.secondary">Apply for leave to get started.</Typography>
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Employee</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Dates</TableCell>
                    <TableCell align="right">Days</TableCell>
                    <TableCell>Reason</TableCell>
                    <TableCell>Status</TableCell>
                    {canDecide && <TableCell align="right">Actions</TableCell>}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.content.map((r) => (
                    <TableRow key={r.id} hover>
                      <TableCell>{r.employeeName ?? '—'}</TableCell>
                      <TableCell>{typeName(r.leaveTypeId)}</TableCell>
                      <TableCell>
                        {r.startDate} → {r.endDate}
                      </TableCell>
                      <TableCell align="right">{r.days}</TableCell>
                      <TableCell>{r.reason ?? '—'}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={r.status}
                          color={STATUS_COLOR[r.status]}
                          variant="outlined"
                        />
                      </TableCell>
                      {canDecide && (
                        <TableCell align="right">
                          {r.status === 'PENDING' ? (
                            <Stack direction="row" spacing={1} justifyContent="flex-end">
                              <Button
                                size="small"
                                color="success"
                                disabled={decide.isPending}
                                onClick={() => decide.mutate({ id: r.id, action: 'approve' })}
                              >
                                Approve
                              </Button>
                              <Button
                                size="small"
                                color="error"
                                disabled={decide.isPending}
                                onClick={() => decide.mutate({ id: r.id, action: 'reject' })}
                              >
                                Reject
                              </Button>
                            </Stack>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              —
                            </Typography>
                          )}
                        </TableCell>
                      )}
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

      {canManageTypes && (
        <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 2 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              Leave types
            </Typography>
            <Button
              size="small"
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => setTypeForm({ open: true, type: null })}
            >
              Add leave type
            </Button>
          </Stack>
          {(types ?? []).length === 0 ? (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No leave types yet.
              </Typography>
            </Box>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Code</TableCell>
                  <TableCell align="right">Days / yr</TableCell>
                  <TableCell>Paid</TableCell>
                  <TableCell>Carry forward</TableCell>
                  <TableCell align="right">Edit</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(types ?? []).map((t) => (
                  <TableRow key={t.id} hover>
                    <TableCell>{t.name}</TableCell>
                    <TableCell>{t.code}</TableCell>
                    <TableCell align="right">{t.daysPerYear}</TableCell>
                    <TableCell>{t.paid ? 'Paid' : 'Unpaid'}</TableCell>
                    <TableCell>{t.carryForward ? 'Yes' : 'No'}</TableCell>
                    <TableCell align="right">
                      <Tooltip title="Edit" arrow>
                        <IconButton size="small" onClick={() => setTypeForm({ open: true, type: t })}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Paper>
      )}

      <ApplyLeaveDialog open={applyOpen} onClose={() => setApplyOpen(false)} />
      <LeaveTypeFormDialog
        open={typeForm.open}
        type={typeForm.type}
        onClose={() => setTypeForm({ open: false, type: null })}
      />
    </Stack>
  );
}
