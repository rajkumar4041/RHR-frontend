import { useMemo, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import GroupIcon from '@mui/icons-material/GroupOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import {
  useDepartments,
  useUpdateDepartment,
  useDepartmentMembers,
  useAssignDepartmentMembers,
  useRemoveDepartmentMember,
  useDesignations,
  useCreateDesignation,
  useEmployees,
} from './employeeApi';
import { AddDepartmentDialog } from './AddDepartmentDialog';
import { SearchSelect } from '@/components/SearchSelect';
import { useHasAnyRole } from '@/features/auth/useRoles';
import { errorMessage } from '@/lib/axios';
import type { Department } from '@/types/employee';

export function DepartmentsPage() {
  const hasAnyRole = useHasAnyRole();
  const canAdd = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'RECRUITER');
  const canManage = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE');
  const [tab, setTab] = useState(0);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Departments</Typography>
        <Typography color="text.secondary">
          Organise your company, assign managers and designations.
        </Typography>
      </Box>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Departments" />
        <Tab label="Designations" />
      </Tabs>

      {tab === 0 ? (
        <DepartmentsTab canAdd={canAdd} canManage={canManage} />
      ) : (
        <DesignationsTab canAdd={canManage} />
      )}
    </Stack>
  );
}

function DepartmentsTab({ canAdd, canManage }: { canAdd: boolean; canManage: boolean }) {
  const { data, isLoading } = useDepartments();
  const [addOpen, setAddOpen] = useState(false);
  const [manage, setManage] = useState<Department | null>(null);

  return (
    <Stack spacing={2}>
      {canAdd && (
        <Stack direction="row" justifyContent="flex-end">
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAddOpen(true)}>
            Add department
          </Button>
        </Stack>
      )}

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (data ?? []).length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">No departments yet.</Typography>
          </Box>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Code</TableCell>
                <TableCell>Manager</TableCell>
                {canManage && <TableCell align="right">Manage</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {(data ?? []).map((d) => (
                <TableRow key={d.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {d.name}
                    </Typography>
                    {d.description && (
                      <Typography variant="caption" color="text.secondary">
                        {d.description}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>{d.code}</TableCell>
                  <TableCell>
                    {d.managerName ? (
                      <Chip size="small" variant="outlined" label={d.managerName} />
                    ) : (
                      <Typography variant="caption" color="text.secondary">
                        Not set
                      </Typography>
                    )}
                  </TableCell>
                  {canManage && (
                    <TableCell align="right">
                      <Tooltip title="Manager & members" arrow>
                        <IconButton size="small" onClick={() => setManage(d)}>
                          <GroupIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>

      <AddDepartmentDialog open={addOpen} onClose={() => setAddOpen(false)} withManager />
      {manage && <ManageDepartmentDialog department={manage} onClose={() => setManage(null)} />}
    </Stack>
  );
}

function ManageDepartmentDialog({ department, onClose }: { department: Department; onClose: () => void }) {
  const update = useUpdateDepartment(department.id);
  const { data: members } = useDepartmentMembers(department.id);
  const assign = useAssignDepartmentMembers(department.id);
  const removeMember = useRemoveDepartmentMember(department.id);
  const employees = useEmployees({ page: 0, size: 200 });

  const [managerId, setManagerId] = useState(department.managerId ?? '');
  const [toAdd, setToAdd] = useState<{ value: string; label: string }[]>([]);
  const [error, setError] = useState<string | null>(null);

  const memberIds = useMemo(() => new Set((members ?? []).map((m) => m.employeeId)), [members]);
  // Assignable employees exclude company admins, existing members, and the chosen
  // department manager (a manager isn't a member of their own department).
  const employeeOptions = useMemo(
    () =>
      (employees.data?.content ?? [])
        .filter((e) => !e.isCompanyAdmin && !memberIds.has(e.id) && e.id !== managerId)
        .map((e) => ({
          value: e.id,
          label: `${e.firstName ?? ''} ${e.lastName ?? ''}`.trim() || e.employeeCode || e.email,
        })),
    [employees.data, memberIds, managerId],
  );
  const managerOptions = useMemo(
    () =>
      (employees.data?.content ?? [])
        .filter((e) => !e.isCompanyAdmin)
        .map((e) => ({
          value: e.id,
          label: `${e.firstName ?? ''} ${e.lastName ?? ''}`.trim() || e.employeeCode || e.email,
        })),
    [employees.data],
  );

  const saveManager = async () => {
    setError(null);
    try {
      await update.mutateAsync({
        name: department.name,
        code: department.code,
        description: department.description,
        managerId: managerId || null,
      });
    } catch (err) {
      setError(errorMessage(err, 'Could not update manager'));
    }
  };

  const addMembers = async () => {
    if (toAdd.length === 0) return;
    setError(null);
    try {
      await assign.mutateAsync(toAdd.map((o) => o.value));
      setToAdd([]);
    } catch (err) {
      setError(errorMessage(err, 'Could not assign employees'));
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {department.name}
        <Typography variant="caption" color="text.secondary" display="block">
          Set the manager and assign employees. Assigned employees report to the manager.
        </Typography>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}

          <Stack direction="row" spacing={1.5} alignItems="center">
            <SearchSelect
              label="Department manager"
              value={managerId}
              onChange={(e) => setManagerId(e.target.value)}
              options={managerOptions}
              sx={{ flex: 1 }}
            />
            <Button variant="outlined" disabled={update.isPending} onClick={saveManager}>
              {update.isPending ? 'Saving…' : 'Save'}
            </Button>
          </Stack>

          <Box>
            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
              Assign employees
            </Typography>
            <Stack direction="row" spacing={1.5} alignItems="flex-start">
              <Autocomplete
                multiple
                size="small"
                sx={{ flex: 1 }}
                options={employeeOptions}
                value={toAdd}
                onChange={(_, v) => setToAdd(v)}
                getOptionLabel={(o) => o.label}
                isOptionEqualToValue={(o, v) => o.value === v.value}
                renderInput={(params) => <TextField {...params} label="Employees" placeholder="Search" />}
              />
              <Button
                variant="contained"
                disabled={assign.isPending || toAdd.length === 0}
                onClick={addMembers}
                sx={{ mt: 0.5 }}
              >
                Add
              </Button>
            </Stack>
          </Box>

          <Box>
            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
              Members ({(members ?? []).length})
            </Typography>
            {(members ?? []).length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No employees in this department yet.
              </Typography>
            ) : (
              <Table size="small">
                <TableBody>
                  {(members ?? []).map((m) => (
                    <TableRow key={m.employeeId} hover>
                      <TableCell>{m.name}</TableCell>
                      <TableCell>{m.employeeCode}</TableCell>
                      <TableCell align="right">
                        <IconButton size="small" color="error" onClick={() => removeMember.mutate(m.employeeId)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

function DesignationsTab({ canAdd }: { canAdd: boolean }) {
  const { data, isLoading } = useDesignations();
  const create = useCreateDesignation();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    try {
      await create.mutateAsync({ title: title.trim(), code: code.trim() });
      setOpen(false);
      setTitle('');
      setCode('');
    } catch (err) {
      setError(errorMessage(err, 'Could not add designation'));
    }
  };

  return (
    <Stack spacing={2}>
      {canAdd && (
        <Stack direction="row" justifyContent="flex-end">
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
            Add designation
          </Button>
        </Stack>
      )}

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (data ?? []).length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">No designations yet.</Typography>
          </Box>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Code</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(data ?? []).map((d) => (
                <TableRow key={d.id} hover>
                  <TableCell>{d.title}</TableCell>
                  <TableCell>{d.code}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Add designation</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} fullWidth autoFocus />
            <TextField
              label="Code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. SE2"
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button variant="contained" disabled={create.isPending || !title.trim() || !code.trim()} onClick={submit}>
            {create.isPending ? 'Adding…' : 'Add'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
