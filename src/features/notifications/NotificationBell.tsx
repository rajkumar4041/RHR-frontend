import { useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Popover,
  Stack,
  Typography,
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/NotificationsNoneOutlined';
import { useNavigate } from 'react-router-dom';
import {
  isDecidable,
  useDecideFromNotification,
  useMarkAllRead,
  useMarkRead,
  useNotifications,
  useUnreadCount,
} from './notificationApi';
import { useHasAnyRole } from '@/features/auth/useRoles';

export function NotificationBell() {
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const { data: unread } = useUnreadCount();
  const { data } = useNotifications();
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();
  const decide = useDecideFromNotification();
  const canDecide = useHasAnyRole()(
    'COMPANY_ADMIN',
    'HR_MANAGER',
    'DEPARTMENT_MANAGER',
    'TEAM_LEADER',
  );

  const items = data?.content ?? [];
  const count = unread?.count ?? 0;

  return (
    <>
      <IconButton onClick={(e) => setAnchor(e.currentTarget)} size="large">
        <Badge badgeContent={count} color="error">
          <NotificationsIcon />
        </Badge>
      </IconButton>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 360, maxHeight: 440 } } }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 1.5 }}>
          <Typography variant="subtitle1">Notifications</Typography>
          {count > 0 && (
            <Button size="small" onClick={() => markAll.mutate()}>
              Mark all read
            </Button>
          )}
        </Stack>
        <Divider />
        {items.length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              You're all caught up.
            </Typography>
          </Box>
        ) : (
          <List disablePadding>
            {items.map((n) => {
              const actionable =
                canDecide && isDecidable(n.entityType) && Boolean(n.entityId) && !n.read;
              return (
                <ListItemButton
                  key={n.id}
                  onClick={() => {
                    if (!n.read) markRead.mutate(n.id);
                    if (n.link) {
                      setAnchor(null);
                      navigate(n.link);
                    }
                  }}
                  sx={{
                    bgcolor: n.read ? 'transparent' : 'action.hover',
                    alignItems: 'flex-start',
                    flexDirection: 'column',
                  }}
                >
                  <ListItemText
                    primary={n.title}
                    secondary={n.message ?? undefined}
                    primaryTypographyProps={{ fontWeight: n.read ? 400 : 600, variant: 'body2' }}
                    sx={{ my: 0 }}
                  />
                  {actionable && (
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ mt: 1 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        disabled={decide.isPending}
                        onClick={() => {
                          decide.mutate({
                            entityType: n.entityType as string,
                            entityId: n.entityId as string,
                            action: 'approve',
                          });
                          markRead.mutate(n.id);
                        }}
                      >
                        Approve
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        disabled={decide.isPending}
                        onClick={() => {
                          decide.mutate({
                            entityType: n.entityType as string,
                            entityId: n.entityId as string,
                            action: 'reject',
                          });
                          markRead.mutate(n.id);
                        }}
                      >
                        Reject
                      </Button>
                    </Stack>
                  )}
                </ListItemButton>
              );
            })}
          </List>
        )}
      </Popover>
    </>
  );
}
