import {
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import {
  useDecideRegularization,
  useDecideWfh,
  useRegularizations,
  useWfhRequests,
  type RequestStatus,
} from './requestApi';
import { useHasAnyRole } from '@/features/auth/useRoles';

const STATUS_COLOR: Record<RequestStatus, 'warning' | 'success' | 'error' | 'default'> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'error',
  CANCELLED: 'default',
};

export function AttendanceRequests() {
  const canDecide = useHasAnyRole()('COMPANY_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'TEAM_LEADER');
  const { data: regs } = useRegularizations(0, 10);
  const { data: wfh } = useWfhRequests(0, 10);
  const decideReg = useDecideRegularization();
  const decideWfh = useDecideWfh();

  const Actions = ({
    status,
    onApprove,
    onReject,
    busy,
  }: {
    status: RequestStatus;
    onApprove: () => void;
    onReject: () => void;
    busy: boolean;
  }) =>
    canDecide && status === 'PENDING' ? (
      <Stack direction="row" spacing={1} justifyContent="flex-end">
        <Button size="small" color="success" disabled={busy} onClick={onApprove}>
          Approve
        </Button>
        <Button size="small" color="error" disabled={busy} onClick={onReject}>
          Reject
        </Button>
      </Stack>
    ) : (
      <Typography variant="caption" color="text.secondary">
        —
      </Typography>
    );

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2.5 }}>
      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        <Typography variant="subtitle1" fontWeight={700} sx={{ p: 2 }}>
          Regularization requests
        </Typography>
        {(regs?.content ?? []).length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ px: 2, pb: 2 }}>
            No regularization requests.
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Employee</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Reason</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(regs?.content ?? []).map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.employeeName ?? '—'}</TableCell>
                  <TableCell>{r.workDate}</TableCell>
                  <TableCell>{r.reason ?? '—'}</TableCell>
                  <TableCell>
                    <Chip size="small" variant="outlined" label={r.status} color={STATUS_COLOR[r.status]} />
                  </TableCell>
                  <TableCell align="right">
                    <Actions
                      status={r.status}
                      busy={decideReg.isPending}
                      onApprove={() => decideReg.mutate({ id: r.id, action: 'approve' })}
                      onReject={() => decideReg.mutate({ id: r.id, action: 'reject' })}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        <Typography variant="subtitle1" fontWeight={700} sx={{ p: 2 }}>
          Work-from-home requests
        </Typography>
        {(wfh?.content ?? []).length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ px: 2, pb: 2 }}>
            No WFH requests.
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Employee</TableCell>
                <TableCell>Dates</TableCell>
                <TableCell>Reason</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(wfh?.content ?? []).map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.employeeName ?? '—'}</TableCell>
                  <TableCell>
                    {r.startDate} → {r.endDate}
                  </TableCell>
                  <TableCell>{r.reason ?? '—'}</TableCell>
                  <TableCell>
                    <Chip size="small" variant="outlined" label={r.status} color={STATUS_COLOR[r.status]} />
                  </TableCell>
                  <TableCell align="right">
                    <Actions
                      status={r.status}
                      busy={decideWfh.isPending}
                      onApprove={() => decideWfh.mutate({ id: r.id, action: 'approve' })}
                      onReject={() => decideWfh.mutate({ id: r.id, action: 'reject' })}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>
    </Box>
  );
}
