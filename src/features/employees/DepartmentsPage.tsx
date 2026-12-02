import { useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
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
import { useDepartments } from './employeeApi';
import { AddDepartmentDialog } from './AddDepartmentDialog';
import { useHasAnyRole } from '@/features/auth/useRoles';

export function DepartmentsPage() {
  const hasAnyRole = useHasAnyRole();
  const canAdd = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'RECRUITER');
  const { data, isLoading } = useDepartments();
  const [addOpen, setAddOpen] = useState(false);

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Box>
          <Typography variant="h4">Departments</Typography>
          <Typography color="text.secondary">Organise your company into departments.</Typography>
        </Box>
        {canAdd && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAddOpen(true)}>
            Add department
          </Button>
        )}
      </Stack>

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (data ?? []).length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">
              No departments yet.{canAdd ? ' Add your first one.' : ''}
            </Typography>
          </Box>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Code</TableCell>
                <TableCell>Description</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(data ?? []).map((d) => (
                <TableRow key={d.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {d.name}
                    </Typography>
                  </TableCell>
                  <TableCell>{d.code}</TableCell>
                  <TableCell>{d.description ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>

      <AddDepartmentDialog open={addOpen} onClose={() => setAddOpen(false)} />
    </Stack>
  );
}
