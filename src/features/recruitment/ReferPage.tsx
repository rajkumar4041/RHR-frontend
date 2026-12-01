import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import GroupAddIcon from '@mui/icons-material/GroupAddOutlined';
import DownloadIcon from '@mui/icons-material/DownloadOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import { humanize } from '@/lib/humanize';
import {
  useReferralPositions,
  useMyReferrals,
  useReceivedReferrals,
  useUpdateReferralStatus,
  useDownloadReferralResume,
} from './referralApi';
import { ReferralFormDialog } from './ReferralFormDialog';
import {
  REFERRAL_STATUSES,
  type Referral,
  type ReferralPosition,
  type ReferralStatus,
} from '@/types/recruitment';

const STATUS_COLOR: Record<ReferralStatus, 'default' | 'info' | 'primary' | 'success' | 'error'> = {
  SUBMITTED: 'default',
  IN_REVIEW: 'info',
  SHORTLISTED: 'primary',
  REJECTED: 'error',
  HIRED: 'success',
};

const hasDetails = (p: ReferralPosition) =>
  Boolean(p.description || p.mustHaveSkills || p.goodToKnow || p.roundsOfInterview || p.preferredCandidate);

/** Read-only view of a position's full description sections. */
function PositionDetailsDialog({
  position,
  onClose,
}: {
  position: ReferralPosition | null;
  onClose: () => void;
}) {
  const sections: { label: string; value: string | null }[] = [
    { label: 'Overview', value: position?.description ?? null },
    { label: 'Must have the following skills', value: position?.mustHaveSkills ?? null },
    { label: 'Good to know', value: position?.goodToKnow ?? null },
    { label: 'Rounds of interview', value: position?.roundsOfInterview ?? null },
    { label: 'Preferred candidate / plus points', value: position?.preferredCandidate ?? null },
  ];
  return (
    <Dialog open={Boolean(position)} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {position?.title}
        {position?.departmentName && (
          <Typography variant="body2" color="text.secondary">
            {position.departmentName}
          </Typography>
        )}
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {sections
            .filter((s) => s.value)
            .map((s) => (
              <Box key={s.label}>
                <Typography variant="subtitle2" fontWeight={700}>
                  {s.label}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
                  {s.value}
                </Typography>
              </Box>
            ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

/**
 * The standalone Refer page for employees without recruitment access.
 * Hiring roles (admin / HR / recruiter) use the tabs inside Recruitment instead.
 */
export function ReferPage() {
  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Refer</Typography>
        <Typography color="text.secondary">
          Help us grow the team — refer great people for our open roles.
        </Typography>
      </Box>
      <ReferTab />
    </Stack>
  );
}

/** Open positions + the current employee's own referrals (self-contained, owns its dialog). */
export function ReferTab() {
  const positions = useReferralPositions();
  const mine = useMyReferrals();
  const download = useDownloadReferralResume();
  const [referPosition, setReferPosition] = useState<ReferralPosition | null>(null);
  const [editReferral, setEditReferral] = useState<Referral | null>(null);
  const [detailsPosition, setDetailsPosition] = useState<ReferralPosition | null>(null);
  const onRefer = (p: ReferralPosition) => setReferPosition(p);

  return (
    <Stack spacing={3}>
      <ReferralFormDialog
        open={Boolean(referPosition)}
        position={referPosition}
        onClose={() => setReferPosition(null)}
      />
      <ReferralFormDialog
        open={Boolean(editReferral)}
        referral={editReferral}
        onClose={() => setEditReferral(null)}
      />
      <PositionDetailsDialog position={detailsPosition} onClose={() => setDetailsPosition(null)} />
      <Box>
        <Typography variant="h6" sx={{ mb: 1.5 }}>
          Active positions
        </Typography>
        {positions.isLoading ? (
          <CircularProgress size={24} />
        ) : (positions.data ?? []).length === 0 ? (
          <Paper elevation={0} sx={{ p: 4, textAlign: 'center', border: '1px solid', borderColor: 'divider' }}>
            <Typography color="text.secondary">No open positions right now.</Typography>
          </Paper>
        ) : (
          <Grid container spacing={2}>
            {(positions.data ?? []).map((p) => (
              <Grid item xs={12} sm={6} md={4} key={p.jobPostingId}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    height: '100%',
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 3,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1,
                  }}
                >
                  <Typography variant="subtitle1" fontWeight={700}>
                    {p.title}
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    {p.departmentName && (
                      <Chip size="small" variant="outlined" label={p.departmentName} />
                    )}
                    <Chip size="small" variant="outlined" label={`${p.openings} opening${p.openings > 1 ? 's' : ''}`} />
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {p.referralCount} referral{p.referralCount === 1 ? '' : 's'} so far
                  </Typography>
                  <Box sx={{ flexGrow: 1 }} />
                  <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<GroupAddIcon />}
                      onClick={() => onRefer(p)}
                    >
                      Refer someone
                    </Button>
                    {hasDetails(p) && (
                      <Button size="small" onClick={() => setDetailsPosition(p)}>
                        Details
                      </Button>
                    )}
                  </Stack>
                </Paper>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      <Box>
        <Typography variant="h6" sx={{ mb: 1.5 }}>
          My referrals
        </Typography>
        <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
          {mine.isLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress size={24} />
            </Box>
          ) : (mine.data ?? []).length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="text.secondary">You haven't referred anyone yet.</Typography>
            </Box>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Candidate</TableCell>
                  <TableCell>Position</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Resume</TableCell>
                  <TableCell align="right">Edit</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(mine.data ?? []).map((r) => (
                  <TableRow key={r.id} hover>
                    <TableCell>{r.candidateName}</TableCell>
                    <TableCell>{r.jobTitle}</TableCell>
                    <TableCell>
                      <Chip size="small" label={humanize(r.status)} color={STATUS_COLOR[r.status]} variant="outlined" />
                    </TableCell>
                    <TableCell align="right">
                      {r.hasResume ? (
                        <Tooltip title="Download resume" arrow>
                          <IconButton
                            size="small"
                            onClick={() => download.mutate({ id: r.id, name: r.resumeName ?? 'resume' })}
                          >
                            <DownloadIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          —
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Tooltip title="Edit referral" arrow>
                        <IconButton size="small" onClick={() => setEditReferral(r)}>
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
      </Box>
    </Stack>
  );
}

/** Hiring team: all referrals with a position filter + status management. */
export function ReceivedTab() {
  const positions = useReferralPositions();
  const [jobPostingId, setJobPostingId] = useState('');
  const received = useReceivedReferrals(jobPostingId || undefined);
  const updateStatus = useUpdateReferralStatus();
  const download = useDownloadReferralResume();
  const [editReferral, setEditReferral] = useState<Referral | null>(null);

  const rows = received.data ?? [];
  const positionOptions = useMemo(() => positions.data ?? [], [positions.data]);

  return (
    <Stack spacing={2}>
      <ReferralFormDialog
        open={Boolean(editReferral)}
        referral={editReferral}
        onClose={() => setEditReferral(null)}
      />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
        <TextField
          select
          size="small"
          label="Filter by position"
          value={jobPostingId}
          onChange={(e) => setJobPostingId(e.target.value)}
          sx={{ minWidth: 280 }}
        >
          <MenuItem value="">All positions</MenuItem>
          {positionOptions.map((p) => (
            <MenuItem key={p.jobPostingId} value={p.jobPostingId}>
              {p.title}
              {p.departmentName ? ` · ${p.departmentName}` : ''} ({p.referralCount})
            </MenuItem>
          ))}
        </TextField>
        <Typography variant="body2" color="text.secondary">
          {rows.length} referral{rows.length === 1 ? '' : 's'}
          {jobPostingId ? ' for this position' : ' across all positions'}
        </Typography>
      </Stack>

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
        {received.isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : rows.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">No referrals yet.</Typography>
          </Box>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Candidate</TableCell>
                <TableCell>Position</TableCell>
                <TableCell>Referred by</TableCell>
                <TableCell>Connection</TableCell>
                <TableCell align="right">Exp.</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Resume</TableCell>
                <TableCell align="right">Edit</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r: Referral) => (
                <TableRow key={r.id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {r.candidateName}
                    </Typography>
                    {r.candidateEmail && (
                      <Typography variant="caption" color="text.secondary">
                        {r.candidateEmail}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {r.jobTitle}
                    {r.departmentName && (
                      <Typography variant="caption" color="text.secondary" display="block">
                        {r.departmentName}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>{r.referrerName}</TableCell>
                  <TableCell>{r.relationship ?? '—'}</TableCell>
                  <TableCell align="right">{r.yearsExperience != null ? `${r.yearsExperience} yr` : '—'}</TableCell>
                  <TableCell>
                    <TextField
                      select
                      size="small"
                      value={r.status}
                      onChange={(e) =>
                        updateStatus.mutate({ id: r.id, status: e.target.value as ReferralStatus })
                      }
                      variant="standard"
                      sx={{ minWidth: 130 }}
                    >
                      {REFERRAL_STATUSES.map((s) => (
                        <MenuItem key={s} value={s}>
                          {humanize(s)}
                        </MenuItem>
                      ))}
                    </TextField>
                  </TableCell>
                  <TableCell align="right">
                    {r.hasResume ? (
                      <Tooltip title="Download resume" arrow>
                        <IconButton
                          size="small"
                          onClick={() => download.mutate({ id: r.id, name: r.resumeName ?? 'resume' })}
                        >
                          <DownloadIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    ) : (
                      <Typography variant="caption" color="text.secondary">
                        —
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Edit referral" arrow>
                      <IconButton size="small" onClick={() => setEditReferral(r)}>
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
    </Stack>
  );
}
