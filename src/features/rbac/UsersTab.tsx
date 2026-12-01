import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useRoles, useRbacUsers, useAssignRoles, type UserRoleView } from './rbacApi';
import { errorMessage } from '@/lib/axios';

export function UsersTab() {
  const { data, isLoading } = useRbacUsers();
  const { data: rolesData } = useRoles();
  const assign = useAssignRoles();

  const [editing, setEditing] = useState<UserRoleView | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editing) {
      setChecked(new Set(editing.roleIds));
      setError(null);
    }
  }, [editing]);

  const roleById = useMemo(() => {
    const map = new Map<string, { name: string; assignable: boolean }>();
    for (const r of rolesData?.roles ?? []) map.set(r.id, { name: r.name, assignable: r.assignable });
    return map;
  }, [rolesData]);

  const assignableRoles = (rolesData?.roles ?? []).filter((r) => r.assignable);

  if (isLoading || !data) return <CircularProgress />;

  const toggle = (id: string) =>
    setChecked((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const save = async () => {
    if (!editing) return;
    setError(null);
    // Keep roles the caller can't assign (preserved server-side too), submit only assignable choices.
    const submit = [...checked].filter((id) => roleById.get(id)?.assignable);
    try {
      await assign.mutateAsync({ userId: editing.id, roleIds: submit });
      setEditing(null);
    } catch (err) {
      setError(errorMessage(err, 'Could not update roles'));
    }
  };

  return (
    <Stack spacing={2}>
      <Typography variant="body2" color="text.secondary">
        Assign roles to people in your company. You can only grant roles below your own level.
      </Typography>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>User</TableCell>
            <TableCell>Roles</TableCell>
            {data.canManage && <TableCell align="right">Actions</TableCell>}
          </TableRow>
        </TableHead>
        <TableBody>
          {data.users.map((u) => (
            <TableRow key={u.id} hover>
              <TableCell>
                <Typography variant="body2" fontWeight={600}>
                  {u.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {u.email}
                </Typography>
              </TableCell>
              <TableCell>
                <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                  {u.roleCodes.length ? (
                    u.roleCodes.map((c) => <Chip key={c} size="small" label={c} variant="outlined" />)
                  ) : (
                    <Typography variant="caption" color="text.secondary">
                      No roles
                    </Typography>
                  )}
                </Stack>
              </TableCell>
              {data.canManage && (
                <TableCell align="right">
                  <Button size="small" disabled={!u.editable} onClick={() => setEditing(u)}>
                    Edit roles
                  </Button>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth="xs">
        <DialogTitle>Roles — {editing?.name}</DialogTitle>
        <DialogContent>
          <Stack sx={{ mt: 1 }}>
            {error && (
              <Typography color="error" variant="body2" sx={{ mb: 1 }}>
                {error}
              </Typography>
            )}
            {/* Roles the caller can't manage are shown but locked. */}
            {(editing?.roleIds ?? [])
              .filter((id) => !roleById.get(id)?.assignable)
              .map((id) => (
                <FormControlLabel
                  key={id}
                  control={<Checkbox checked disabled />}
                  label={
                    <Box>
                      <Typography variant="body2">{roleById.get(id)?.name ?? 'Role'}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Above your level — can't change
                      </Typography>
                    </Box>
                  }
                />
              ))}
            {assignableRoles.map((r) => (
              <FormControlLabel
                key={r.id}
                control={<Checkbox checked={checked.has(r.id)} onChange={() => toggle(r.id)} />}
                label={r.name}
              />
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button variant="contained" disabled={assign.isPending} onClick={save}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
