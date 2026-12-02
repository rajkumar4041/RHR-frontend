import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material';
import { useCreateDepartment, useEmployees } from './employeeApi';
import { SearchSelect } from '@/components/SearchSelect';
import { errorMessage } from '@/lib/axios';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Called with the new department's id after a successful create. */
  onCreated?: (id: string) => void;
  /** Show the optional "Department manager" picker (off for inline pickers). */
  withManager?: boolean;
}

/** Small dialog to create a department (name + code, optional manager). Reused across screens. */
export function AddDepartmentDialog({ open, onClose, onCreated, withManager }: Props) {
  const createDepartment = useCreateDepartment();
  const employees = useEmployees({ page: 0, size: 200, enabled: Boolean(withManager) });
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [managerId, setManagerId] = useState('');
  const [error, setError] = useState<string | null>(null);

  // The manager picker includes everyone, company admins included.
  const employeeOptions = useMemo(
    () =>
      (employees.data?.content ?? []).map((e) => ({
        value: e.id,
        label: `${e.firstName ?? ''} ${e.lastName ?? ''}`.trim() || e.employeeCode || e.email,
      })),
    [employees.data],
  );

  useEffect(() => {
    if (open) {
      setName('');
      setCode('');
      setManagerId('');
      setError(null);
    }
  }, [open]);

  const submit = async () => {
    setError(null);
    try {
      const created = await createDepartment.mutateAsync({
        name: name.trim(),
        code: code.trim(),
        managerId: managerId || null,
      });
      onCreated?.(created.id);
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not create department'));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Add department</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} fullWidth autoFocus />
          <TextField
            label="Code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. ENG"
            fullWidth
          />
          {withManager && (
            <SearchSelect
              label="Department manager (optional)"
              value={managerId}
              onChange={(e) => setManagerId(e.target.value)}
              options={employeeOptions}
              fullWidth
            />
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={createDepartment.isPending || !name.trim() || !code.trim()}
          onClick={submit}
        >
          {createDepartment.isPending ? 'Adding…' : 'Add'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
