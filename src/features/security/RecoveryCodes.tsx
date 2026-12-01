import { Alert, Box, Button, Stack } from '@mui/material';
import DownloadIcon from '@mui/icons-material/DownloadOutlined';
import ContentCopyIcon from '@mui/icons-material/ContentCopyOutlined';
import { downloadRecoveryCodes } from './mfaUtils';

/** Shows the one-time recovery codes with download + copy actions. */
export function RecoveryCodes({ codes, accountEmail }: { codes: string[]; accountEmail?: string }) {
  return (
    <Stack spacing={2}>
      <Alert severity="warning">
        Save these recovery codes now — each works <strong>once</strong>, and they won't be shown
        again. Use one to sign in if you lose access to your {`authenticator / email`}.
      </Alert>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 1,
          p: 2,
          border: '1px dashed',
          borderColor: 'divider',
          borderRadius: 1,
          fontFamily: 'monospace',
          fontSize: 15,
          letterSpacing: 1,
        }}
      >
        {codes.map((c) => (
          <Box key={c} sx={{ textAlign: 'center', py: 0.5 }}>
            {c}
          </Box>
        ))}
      </Box>
      <Stack direction="row" spacing={1.5}>
        <Button
          startIcon={<DownloadIcon />}
          variant="contained"
          onClick={() => downloadRecoveryCodes(codes, accountEmail)}
        >
          Download
        </Button>
        <Button
          startIcon={<ContentCopyIcon />}
          onClick={() => navigator.clipboard?.writeText(codes.join('\n'))}
        >
          Copy
        </Button>
      </Stack>
    </Stack>
  );
}
