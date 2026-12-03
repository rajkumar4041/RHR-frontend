import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import type { JobPosting } from '@/types/recruitment';

/** Read-only view of everything the recruiter put on a job posting. */
export function JobDetailsDialog({ job, onClose }: { job: JobPosting | null; onClose: () => void }) {
  const sections: { label: string; value: string | null }[] = [
    { label: 'Overview', value: job?.description ?? null },
    { label: 'Must have the following skills', value: job?.mustHaveSkills ?? null },
    { label: 'Good to know', value: job?.goodToKnow ?? null },
    { label: 'Preferred candidate / plus points', value: job?.preferredCandidate ?? null },
  ];
  const filled = sections.filter((s) => s.value && s.value.trim());

  return (
    <Dialog open={Boolean(job)} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {job?.title}
        {job?.departmentName && (
          <Typography variant="body2" color="text.secondary">
            {job.departmentName}
          </Typography>
        )}
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip size="small" variant="outlined" label={`${job?.openings ?? 0} opening${job?.openings === 1 ? '' : 's'}`} />
            {job?.status && <Chip size="small" variant="outlined" label={job.status} />}
            {job?.postedByName && (
              <Chip size="small" variant="outlined" label={`Posted by ${job.postedByName}`} />
            )}
          </Stack>

          {filled.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No description was added for this role.
            </Typography>
          ) : (
            filled.map((s) => (
              <Box key={s.label}>
                <Typography variant="subtitle2" fontWeight={700}>
                  {s.label}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-line' }}>
                  {s.value}
                </Typography>
              </Box>
            ))
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
