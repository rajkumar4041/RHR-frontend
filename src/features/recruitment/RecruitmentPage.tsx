import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  Typography,
} from '@mui/material';
import { SearchSelect } from '@/components/SearchSelect';
import { humanize } from '@/lib/humanize';
import AddIcon from '@mui/icons-material/Add';
import PersonAddIcon from '@mui/icons-material/PersonAddAlt1Outlined';
import { useCloseJobPosting, useJobPostings } from './recruitmentApi';
import { JobPostingFormDialog } from './JobPostingFormDialog';
import { JobDetailsDialog } from './JobDetailsDialog';
import { CandidateFormDialog } from './CandidateFormDialog';
import { ReferTab, ReceivedTab } from './ReferPage';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { JOB_STATUSES, type JobPosting, type JobStatus } from '@/types/recruitment';
import { useHasAnyRole } from '@/features/auth/useRoles';

const STATUS_COLOR: Record<JobStatus, 'success' | 'default'> = {
  OPEN: 'success',
  CLOSED: 'default',
};

export function RecruitmentPage() {
  const hasAnyRole = useHasAnyRole();
  const canWrite = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'RECRUITER');
  const [tab, setTab] = useState(0);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Recruitment</Typography>
        <Typography color="text.secondary">
          Manage job postings, refer candidates and review referrals.
        </Typography>
      </Box>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Job postings" />
        <Tab label="Refer a candidate" />
        <Tab label="Referrals received" />
      </Tabs>

      {tab === 0 && <JobPostingsTab canWrite={canWrite} />}
      {tab === 1 && <ReferTab />}
      {tab === 2 && <ReceivedTab />}
    </Stack>
  );
}

/** Job postings list with create/close actions. */
function JobPostingsTab({ canWrite }: { canWrite: boolean }) {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [status, setStatus] = useState<string>('');
  const [jobFormOpen, setJobFormOpen] = useState(false);
  const [candidateFormOpen, setCandidateFormOpen] = useState(false);
  const [toEdit, setToEdit] = useState<JobPosting | null>(null);
  const [toClose, setToClose] = useState<JobPosting | null>(null);
  const [toView, setToView] = useState<JobPosting | null>(null);

  const { data, isLoading, isError, refetch } = useJobPostings({
    page,
    size,
    status: status || undefined,
  });
  const closeJob = useCloseJobPosting();

  return (
    <Stack spacing={2}>
      {canWrite && (
        <Stack direction="row" spacing={1.5} justifyContent="flex-end">
          <Button variant="outlined" startIcon={<PersonAddIcon />} onClick={() => setCandidateFormOpen(true)}>
            New candidate
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setJobFormOpen(true)}>
            Post a job
          </Button>
        </Stack>
      )}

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
              ...JOB_STATUSES.map((s) => ({ value: s, label: humanize(s) })),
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
              Failed to load job postings.
            </Alert>
          </Box>
        ) : !data || data.content.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography variant="h6">No job postings yet</Typography>
            <Typography color="text.secondary">
              {canWrite ? 'Post your first job to get started.' : 'Nothing to show.'}
            </Typography>
          </Box>
        ) : (
          <>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Title</TableCell>
                    <TableCell>Department</TableCell>
                    <TableCell>Posted by</TableCell>
                    <TableCell align="right">Openings</TableCell>
                    <TableCell>Status</TableCell>
                    {canWrite && <TableCell align="right">Actions</TableCell>}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.content.map((job) => (
                    <TableRow key={job.id} hover>
                      <TableCell>
                        <Button
                          variant="text"
                          size="small"
                          onClick={() => setToView(job)}
                          sx={{ textTransform: 'none', p: 0, minWidth: 0, fontWeight: 600, justifyContent: 'flex-start' }}
                        >
                          {job.title}
                        </Button>
                      </TableCell>
                      <TableCell>{job.departmentName ?? '—'}</TableCell>
                      <TableCell>
                        {job.postedByName ? (
                          <>
                            <Typography variant="body2">{job.postedByName}</Typography>
                            {job.postedByEmail && (
                              <Typography variant="caption" color="text.secondary">
                                {job.postedByEmail}
                              </Typography>
                            )}
                          </>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell align="right">{job.openings}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={job.status}
                          color={STATUS_COLOR[job.status]}
                          variant="outlined"
                        />
                      </TableCell>
                      {canWrite && (
                        <TableCell align="right">
                          <Button size="small" onClick={() => setToEdit(job)}>
                            Edit
                          </Button>
                          {job.status === 'OPEN' && (
                            <Button size="small" color="error" onClick={() => setToClose(job)}>
                              Close
                            </Button>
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

      <JobPostingFormDialog open={jobFormOpen} onClose={() => setJobFormOpen(false)} />
      <JobPostingFormDialog open={Boolean(toEdit)} job={toEdit} onClose={() => setToEdit(null)} />
      <JobDetailsDialog job={toView} onClose={() => setToView(null)} />
      <CandidateFormDialog open={candidateFormOpen} onClose={() => setCandidateFormOpen(false)} />

      <ConfirmDialog
        open={Boolean(toClose)}
        title="Close job posting"
        message={`Close "${toClose?.title}"? It will no longer accept applications.`}
        confirmLabel="Close job"
        destructive
        onCancel={() => setToClose(null)}
        onConfirm={async () => {
          if (toClose) await closeJob.mutateAsync(toClose.id);
          setToClose(null);
        }}
      />
    </Stack>
  );
}
