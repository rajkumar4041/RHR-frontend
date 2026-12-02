import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { SearchSelect } from '@/components/SearchSelect';
import { humanize } from '@/lib/humanize';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import KeyIcon from '@mui/icons-material/VpnKeyOutlined';
import {
  useDeleteEmployee,
  useEmployees,
  useInviteEmployeeLogin,
  useDepartments,
  useChangeEmployeeDepartment,
} from './employeeApi';
import { EmployeeFormDialog } from './EmployeeFormDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
  EMPLOYMENT_STATUSES,
  type Department,
  type Employee,
  type EmploymentStatus,
} from '@/types/employee';
import { useHasAnyRole } from '@/features/auth/useRoles';
import { useDebounce } from '@/lib/useDebounce';

const STATUS_COLOR: Record<EmploymentStatus, 'success' | 'warning' | 'error' | 'default'> = {
  ACTIVE: 'success',
  ON_LEAVE: 'warning',
  SUSPENDED: 'warning',
  TERMINATED: 'error',
  RESIGNED: 'default',
};

/**
 * Shows the employee's department as plain text; clicking reveals a dropdown to
 * reassign it inline. Read-only roles just see the name.
 */
function DepartmentCell({
  employee,
  departments,
  canWrite,
}: {
  employee: Employee;
  departments: Department[];
  canWrite: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const change = useChangeEmployeeDepartment();
  const name = departments.find((d) => d.id === employee.departmentId)?.name ?? '—';

  if (!canWrite) {
    return <>{name}</>;
  }
  if (!editing) {
    return (
      <Box
        onClick={() => setEditing(true)}
        sx={{
          cursor: 'pointer',
          borderBottom: '1px dashed',
          borderColor: 'divider',
          display: 'inline-block',
          '&:hover': { color: 'primary.main' },
        }}
      >
        {name}
      </Box>
    );
  }
  return (
    <SearchSelect
      size="small"
      value={employee.departmentId ?? ''}
      disabled={change.isPending}
      onChange={(e) => {
        const next = (e.target.value as string) || null;
        if (next !== (employee.departmentId ?? null)) {
          change.mutate({
            employeeId: employee.id,
            departmentId: next,
            previousDepartmentId: employee.departmentId ?? null,
          });
        }
        setEditing(false);
      }}
      sx={{ minWidth: 180 }}
      options={[
        { value: '', label: '—' },
        ...departments.map((d) => ({ value: d.id, label: d.name })),
      ]}
    />
  );
}

export function EmployeesPage() {
  const hasAnyRole = useHasAnyRole();
  const canWrite = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE');

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [status, setStatus] = useState<string>('');
  const [minYears, setMinYears] = useState<string>('');
  const [editing, setEditing] = useState<Employee | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Employee | null>(null);
  const invite = useInviteEmployeeLogin();
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);
  const sendInvite = async (e: Employee) => {
    setInviteMsg(null);
    try {
      await invite.mutateAsync(e.id);
      setInviteMsg(
        `${e.hasLogin ? 'Set-password link resent' : 'Login created & link sent'} to ${e.email}`,
      );
    } catch {
      setInviteMsg('Could not send the link');
    }
  };

  const [q, setQ] = useState('');
  const debouncedQ = useDebounce(q.trim(), 300);
  const { data, isLoading, isError, refetch } = useEmployees({
    page,
    size,
    status: status || undefined,
    minYears: minYears ? Number(minYears) : undefined,
    q: debouncedQ || undefined,
  });
  const showSalary = (data?.content ?? []).some((e) => e.grossSalary != null);
  const deleteEmployee = useDeleteEmployee();
  const { data: departments } = useDepartments();

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (e: Employee) => {
    setEditing(e);
    setFormOpen(true);
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Box>
          <Typography variant="h4">Employees</Typography>
          <Typography color="text.secondary">Manage your organisation's people</Typography>
        </Box>
        {canWrite && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Add employee
          </Button>
        )}
      </Stack>

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" spacing={2} sx={{ p: 2 }}>
          <TextField
            size="small"
            label="Search name or email"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: 240 }}
          />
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
              ...EMPLOYMENT_STATUSES.map((s) => ({ value: s, label: humanize(s) })),
            ]}
          />
          <SearchSelect
            size="small"
            label="Experience"
            value={minYears}
            onChange={(e) => {
              setMinYears(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: 180 }}
            options={[
              { value: '', label: 'Any experience' },
              ...[1, 2, 3, 5, 10].map((y) => ({ value: String(y), label: `${y}+ years` })),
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
              Failed to load employees.
            </Alert>
          </Box>
        ) : !data || data.content.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography variant="h6">No employees yet</Typography>
            <Typography color="text.secondary">
              {canWrite ? 'Add your first employee to get started.' : 'Nothing to show.'}
            </Typography>
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Code</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Department</TableCell>
                    <TableCell align="right">Experience</TableCell>
                    {showSalary && <TableCell align="right">Salary (gross)</TableCell>}
                    <TableCell>Status</TableCell>
                    {canWrite && <TableCell align="right">Actions</TableCell>}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.content.map((e) => (
                    <TableRow key={e.id} hover>
                      <TableCell>{e.employeeCode}</TableCell>
                      <TableCell>
                        {e.firstName} {e.lastName}
                      </TableCell>
                      <TableCell>{e.email}</TableCell>
                      <TableCell>
                        <DepartmentCell
                          employee={e}
                          departments={departments ?? []}
                          canWrite={canWrite}
                        />
                      </TableCell>
                      <TableCell align="right">
                        {e.tenureYears != null ? `${e.tenureYears} yr${e.tenureYears === 1 ? '' : 's'}` : '—'}
                      </TableCell>
                      {showSalary && (
                        <TableCell align="right">
                          {e.grossSalary != null ? `₹${e.grossSalary.toLocaleString('en-IN')}` : '—'}
                        </TableCell>
                      )}
                      <TableCell>
                        <Chip
                          size="small"
                          label={e.employmentStatus.replace('_', ' ')}
                          color={STATUS_COLOR[e.employmentStatus]}
                          variant="outlined"
                        />
                      </TableCell>
                      {canWrite && (
                        <TableCell align="right">
                          <Tooltip title={e.hasLogin ? 'Resend set-password link' : 'Create login & send link'}>
                            <IconButton size="small" disabled={invite.isPending} onClick={() => sendInvite(e)}>
                              <KeyIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Edit">
                            <IconButton size="small" onClick={() => openEdit(e)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <IconButton size="small" color="error" onClick={() => setToDelete(e)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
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

      <EmployeeFormDialog open={formOpen} employee={editing} onClose={() => setFormOpen(false)} />

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete employee"
        message={`Delete ${toDelete?.firstName} ${toDelete?.lastName}? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (toDelete) await deleteEmployee.mutateAsync(toDelete.id);
          setToDelete(null);
        }}
      />

      <Snackbar
        open={Boolean(inviteMsg)}
        autoHideDuration={4000}
        onClose={() => setInviteMsg(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="info" onClose={() => setInviteMsg(null)}>
          {inviteMsg}
        </Alert>
      </Snackbar>
    </Stack>
  );
}
