import { useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import UploadIcon from '@mui/icons-material/UploadFileOutlined';
import ClearIcon from '@mui/icons-material/ClearOutlined';
import { useRaiseSupport } from './supportApi';
import { errorMessage } from '@/lib/axios';

/** Help & support — raise a query to the platform provider (title, description, optional document link or upload). */
export function SupportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const raise = useRaiseSupport();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = () => {
    setTitle('');
    setDescription('');
    setDocumentUrl('');
    setFile(null);
    setError(null);
    setDone(false);
    onClose();
  };

  const submit = async () => {
    setError(null);
    try {
      await raise.mutateAsync({
        title: title.trim(),
        description: description.trim() || undefined,
        documentUrl: documentUrl.trim() || undefined,
        file,
      });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err, 'Could not send your request'));
    }
  };

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth>
      <DialogTitle>Help &amp; support</DialogTitle>
      <DialogContent>
        {done ? (
          <Alert severity="success" sx={{ mt: 1 }}>
            Thanks — your request has been sent. We'll get back to you.
          </Alert>
        ) : (
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <Typography variant="body2" color="text.secondary">
              Tell us what you need help with. Our team will follow up.
            </Typography>
            <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} fullWidth autoFocus />
            <TextField
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              multiline
              minRows={4}
              fullWidth
            />
            <TextField
              label="Document link (optional)"
              value={documentUrl}
              onChange={(e) => setDocumentUrl(e.target.value)}
              placeholder="https://… a screenshot or doc"
              fullWidth
            />
            {/* Or upload a document */}
            <Box>
              <input
                ref={inputRef}
                type="file"
                hidden
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null);
                  e.target.value = '';
                }}
              />
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Button variant="outlined" size="small" startIcon={<UploadIcon />} onClick={() => inputRef.current?.click()}>
                  Upload a document
                </Button>
                {file && (
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 220 }}>
                      {file.name}
                    </Typography>
                    <Button size="small" color="inherit" startIcon={<ClearIcon fontSize="small" />} onClick={() => setFile(null)}>
                      Remove
                    </Button>
                  </Stack>
                )}
              </Stack>
              <Typography variant="caption" color="text.secondary">
                Attach a link or upload a file (screenshot, PDF, doc).
              </Typography>
            </Box>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={close} color="inherit">
          {done ? 'Close' : 'Cancel'}
        </Button>
        {!done && (
          <Button onClick={submit} variant="contained" disabled={!title.trim() || raise.isPending}>
            {raise.isPending ? 'Sending…' : 'Send request'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
