import { useState, type ReactNode } from 'react';
import { Box, IconButton, Tooltip, Typography } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOffOutlined';

/**
 * Hides sensitive content behind a blur until the user clicks the preview (eye)
 * button. Once revealed, a small hide button sits at the top-right corner to
 * blur it again — handy for payroll on a shared screen.
 */
export function BlurGuard({
  children,
  hint = 'Hidden for privacy — click to view',
}: {
  children: ReactNode;
  hint?: string;
}) {
  const [revealed, setRevealed] = useState(false);

  return (
    <Box sx={{ position: 'relative' }}>
      {revealed && (
        <Tooltip title="Hide" arrow>
          <IconButton
            onClick={() => setRevealed(false)}
            size="small"
            sx={{
              position: 'absolute',
              top: 0,
              right: 0,
              zIndex: 3,
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
              '&:hover': { bgcolor: 'background.paper' },
            }}
          >
            <VisibilityOffIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      <Box
        sx={{
          filter: revealed ? 'none' : 'blur(9px)',
          transition: 'filter 200ms ease',
          pointerEvents: revealed ? 'auto' : 'none',
          userSelect: revealed ? 'auto' : 'none',
        }}
        aria-hidden={!revealed}
      >
        {children}
      </Box>

      {!revealed && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1.5,
          }}
        >
          <Tooltip title="Preview" arrow>
            <IconButton
              onClick={() => setRevealed(true)}
              size="large"
              sx={{
                bgcolor: 'background.paper',
                boxShadow: 4,
                p: 2,
                '&:hover': { bgcolor: 'background.paper' },
              }}
            >
              <VisibilityIcon fontSize="large" color="primary" />
            </IconButton>
          </Tooltip>
          <Typography variant="body2" color="text.secondary">
            {hint}
          </Typography>
        </Box>
      )}
    </Box>
  );
}
