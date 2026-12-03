import {
  Box,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
  IconButton,
} from '@mui/material';
import DoneIcon from '@mui/icons-material/CheckCircleOutline';
import CallIcon from '@mui/icons-material/PhoneInTalkOutlined';
import { usePlanRequests, useUpdatePlanRequestStatus } from './platformApi';

const STATUS_COLOR: Record<string, 'warning' | 'info' | 'default'> = {
  NEW: 'warning',
  CONTACTED: 'info',
  CLOSED: 'default',
};
const fmt = (iso: string) => new Date(iso).toLocaleString();

/** Platform admin view of companies' plan-change requests. */
export function PlanRequestsCard() {
  const { data, isLoading } = usePlanRequests();
  const update = useUpdatePlanRequestStatus();
  const rows = data ?? [];
  const newCount = rows.filter((r) => r.status === 'NEW').length;

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ p: 2 }}>
        <Typography variant="h6">Plan change requests</Typography>
        {newCount > 0 && <Chip size="small" color="warning" label={`${newCount} new`} />}
      </Stack>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
          <CircularProgress size={22} />
        </Box>
      ) : rows.length === 0 ? (
        <Box sx={{ p: 3, textAlign: 'center' }}>
          <Typography color="text.secondary" variant="body2">
            No plan change requests.
          </Typography>
        </Box>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Company</TableCell>
              <TableCell>Requested by</TableCell>
              <TableCell>Plan</TableCell>
              <TableCell align="right">Employees</TableCell>
              <TableCell>When</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id} hover>
                <TableCell>
                  <Typography variant="body2" fontWeight={600}>
                    {r.companyName}
                  </Typography>
                </TableCell>
                <TableCell>
                  {r.requesterName && (
                    <Typography variant="body2" fontWeight={600}>
                      {r.requesterName}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary">
                    {r.requesterEmail}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    variant="outlined"
                    label={r.planType === 'UNLIMITED' ? 'Unlimited' : 'Per employee'}
                  />
                </TableCell>
                <TableCell align="right">
                  {r.planType === 'PER_EMPLOYEE' ? (
                    <Typography variant="body2">
                      {r.employeesStated ?? '—'} <Typography component="span" variant="caption" color="text.secondary">stated</Typography>
                    </Typography>
                  ) : (
                    <Typography variant="caption" color="text.secondary">unlimited</Typography>
                  )}
                  <Typography variant="caption" color="text.secondary" display="block">
                    {r.employeesOnSystem} on system
                  </Typography>
                </TableCell>
                <TableCell>{fmt(r.createdAt)}</TableCell>
                <TableCell>
                  <Chip size="small" label={r.status} color={STATUS_COLOR[r.status] ?? 'default'} variant="outlined" />
                </TableCell>
                <TableCell align="right">
                  {r.status !== 'CONTACTED' && (
                    <Tooltip title="Mark contacted" arrow>
                      <IconButton size="small" onClick={() => update.mutate({ id: r.id, status: 'CONTACTED' })}>
                        <CallIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {r.status !== 'CLOSED' && (
                    <Tooltip title="Mark closed" arrow>
                      <IconButton size="small" onClick={() => update.mutate({ id: r.id, status: 'CLOSED' })}>
                        <DoneIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Paper>
  );
}
