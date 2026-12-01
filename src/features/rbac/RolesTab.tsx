import { useEffect, useMemo, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/AddOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreOutlined';
import {
  usePermissions,
  useRoles,
  useCreateRole,
  useUpdateRole,
  useDeleteRole,
  type Permission,
  type RoleView,
} from './rbacApi';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { errorMessage } from '@/lib/axios';

function groupByModule(perms: Permission[]) {
  const map = new Map<string, Permission[]>();
  for (const p of perms) {
    const list = map.get(p.module) ?? [];
    list.push(p);
    map.set(p.module, list);
  }
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

function RoleFormDialog({
  open,
  role,
  permissions,
  onClose,
}: {
  open: boolean;
  role: RoleView | null;
  permissions: Permission[];
  onClose: () => void;
}) {
  const create = useCreateRole();
  const update = useUpdateRole();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  // Reset form when the dialog opens for a given role.
  useEffect(() => {
    if (open) {
      setName(role?.name ?? '');
      setDescription(role?.description ?? '');
      setSelected(new Set(role?.permissionCodes ?? []));
      setError(null);
    }
  }, [open, role]);

  const grouped = useMemo(() => groupByModule(permissions), [permissions]);

  const toggle = (code: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });

  const save = async () => {
    setError(null);
    const payload = { name: name.trim(), description, permissionCodes: [...selected] };
    try {
      if (role) await update.mutateAsync({ id: role.id, ...payload });
      else await create.mutateAsync(payload);
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not save role'));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{role ? `Edit role — ${role.name}` : 'New role'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          {error && <Typography color="error" variant="body2">{error}</Typography>}
          <TextField label="Role name" value={name} onChange={(e) => setName(e.target.value)} fullWidth autoFocus />
          <TextField
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            fullWidth
            multiline
            minRows={2}
          />
          <Divider>Permissions</Divider>
          {grouped.map(([module, perms]) => (
            <Accordion key={module} disableGutters elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography sx={{ textTransform: 'capitalize', fontWeight: 600 }}>
                  {module}{' '}
                  <Typography component="span" variant="caption" color="text.secondary">
                    ({perms.filter((p) => selected.has(p.code)).length}/{perms.length})
                  </Typography>
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Stack>
                  {perms.map((p) => (
                    <FormControlLabel
                      key={p.code}
                      control={<Checkbox size="small" checked={selected.has(p.code)} onChange={() => toggle(p.code)} />}
                      label={
                        <Box>
                          <Typography variant="body2">{p.code}</Typography>
                          {p.description && (
                            <Typography variant="caption" color="text.secondary">
                              {p.description}
                            </Typography>
                          )}
                        </Box>
                      }
                    />
                  ))}
                </Stack>
              </AccordionDetails>
            </Accordion>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={!name.trim() || create.isPending || update.isPending} onClick={save}>
          {role ? 'Save' : 'Create role'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function RolesTab() {
  const { data, isLoading } = useRoles();
  const { data: permissions } = usePermissions();
  const del = useDeleteRole();

  const [form, setForm] = useState<{ open: boolean; role: RoleView | null }>({ open: false, role: null });
  const [pendingDelete, setPendingDelete] = useState<RoleView | null>(null);

  if (isLoading || !data) {
    return <CircularProgress />;
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="body2" color="text.secondary">
          System roles are shared templates (read-only). Create custom roles for your company below.
        </Typography>
        {data.canManage && (
          <Button startIcon={<AddIcon />} variant="contained" onClick={() => setForm({ open: true, role: null })}>
            New role
          </Button>
        )}
      </Stack>

      <Stack spacing={1.5}>
        {data.roles.map((r) => (
          <Paper key={r.id} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
              <Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography fontWeight={700}>{r.name}</Typography>
                  <Chip size="small" label={r.system ? 'System' : 'Custom'} variant="outlined" />
                  <Typography variant="caption" color="text.secondary">
                    {r.userCount} {r.userCount === 1 ? 'user' : 'users'}
                  </Typography>
                </Stack>
                {r.description && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {r.description}
                  </Typography>
                )}
                <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                  {r.permissionCodes.length === 0 ? (
                    <Typography variant="caption" color="text.secondary">
                      No permissions
                    </Typography>
                  ) : (
                    r.permissionCodes.map((p) => <Chip key={p} size="small" label={p} />)
                  )}
                </Stack>
              </Box>
              {r.editable && (
                <Stack direction="row">
                  <Tooltip title="Edit" arrow>
                    <IconButton size="small" onClick={() => setForm({ open: true, role: r })}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete" arrow>
                    <IconButton size="small" color="error" onClick={() => setPendingDelete(r)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>
              )}
            </Stack>
          </Paper>
        ))}
      </Stack>

      <RoleFormDialog
        open={form.open}
        role={form.role}
        permissions={permissions ?? []}
        onClose={() => setForm({ open: false, role: null })}
      />

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete role"
        message={`Delete the custom role "${pendingDelete?.name}"? It will be removed from everyone who has it.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (pendingDelete) await del.mutateAsync(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </Stack>
  );
}
