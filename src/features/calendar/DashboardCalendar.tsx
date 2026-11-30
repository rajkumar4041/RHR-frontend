import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightIcon from '@mui/icons-material/ChevronRightRounded';
import AddIcon from '@mui/icons-material/Add';
import EventNoteIcon from '@mui/icons-material/EventNoteOutlined';
import EditCalendarIcon from '@mui/icons-material/EditCalendarOutlined';
import HomeWorkIcon from '@mui/icons-material/HomeWorkOutlined';
import { useCalendarEvents, type CalendarEvent } from './calendarApi';
import { AddHolidayDialog } from './AddHolidayDialog';
import { useHasAnyRole } from '@/features/auth/useRoles';
import { useAttendance } from '@/features/attendance/attendanceApi';
import { RegularizeDialog } from '@/features/attendance/RegularizeDialog';
import { WfhDialog } from '@/features/attendance/WfhDialog';
import { ApplyLeaveDialog } from '@/features/leave/ApplyLeaveDialog';
import type { AttendanceStatus } from '@/types/attendance';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

const ATTENDANCE_DOT: Record<AttendanceStatus, string> = {
  PRESENT: '#16a34a',
  ABSENT: '#e11d48',
  HALF_DAY: '#d97706',
  ON_LEAVE: '#a855f7',
};

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <Stack direction="row" spacing={0.75} alignItems="center">
      <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: color }} />
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Stack>
  );
}

export function DashboardCalendar({ employeeId }: { employeeId?: string | null } = {}) {
  const canManage = useHasAnyRole()('COMPANY_ADMIN', 'HR_MANAGER');
  const now = new Date();
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [addOpen, setAddOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [regOpen, setRegOpen] = useState(false);
  const [wfhOpen, setWfhOpen] = useState(false);
  const actionsEnabled = Boolean(employeeId);

  const openDayMenu = (e: React.MouseEvent<HTMLElement>, dateStr: string) => {
    if (!actionsEnabled) return;
    setSelectedDate(dateStr);
    setMenuAnchor(e.currentTarget);
  };
  const closeMenu = () => setMenuAnchor(null);

  const { year, month } = cursor;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0
  const from = iso(year, month, 1);
  const to = iso(year, month, daysInMonth);
  const todayStr = iso(now.getFullYear(), now.getMonth(), now.getDate());

  const { data: events, isLoading } = useCalendarEvents(from, to);
  const { data: attendance } = useAttendance({
    page: 0,
    size: 40,
    employeeId: employeeId ?? undefined,
    from,
    to,
  });

  const attendanceByDate = useMemo(() => {
    const map = new Map<string, AttendanceStatus>();
    if (employeeId) {
      for (const r of attendance?.content ?? []) map.set(r.workDate, r.status);
    }
    return map;
  }, [attendance, employeeId]);

  const cells = useMemo(() => {
    const list: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) list.push(d);
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [firstWeekday, daysInMonth]);

  const eventsOn = (dateStr: string): CalendarEvent[] =>
    (events ?? []).filter((e) => e.startDate <= dateStr && dateStr <= e.endDate);

  const monthLabel = new Date(year, month, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const shift = (delta: number) => {
    const m = month + delta;
    setCursor({ year: year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 });
  };
  const goToday = () => setCursor({ year: now.getFullYear(), month: now.getMonth() });

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, p: 2.5 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
        <Box>
          <Typography variant="h6" fontWeight={700} sx={{ lineHeight: 1.1 }}>
            {monthLabel}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Attendance, leaves & holidays
          </Typography>
        </Box>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          {canManage && (
            <Button size="small" startIcon={<AddIcon />} onClick={() => setAddOpen(true)} sx={{ mr: 0.5 }}>
              Holiday
            </Button>
          )}
          <Button size="small" variant="text" onClick={goToday} sx={{ minWidth: 0, px: 1 }}>
            Today
          </Button>
          <IconButton
            size="small"
            onClick={() => shift(-1)}
            sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}
          >
            <ChevronLeftIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            onClick={() => shift(1)}
            sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}
          >
            <ChevronRightIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Stack>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
          <CircularProgress size={28} />
        </Box>
      ) : (
        <>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.75, mb: 1 }}>
            {WEEKDAYS.map((w) => (
              <Typography key={w} variant="caption" color="text.secondary" align="center" fontWeight={600}>
                {w}
              </Typography>
            ))}
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.75 }}>
            {cells.map((d, i) => {
              if (d === null) return <Box key={`b${i}`} sx={{ minHeight: 80 }} />;
              const dateStr = iso(year, month, d);
              const dayEvents = eventsOn(dateStr);
              const isToday = dateStr === todayStr;
              const col = (i % 7);
              const isWeekend = col >= 5;
              const att = attendanceByDate.get(dateStr);
              return (
                <Box
                  key={dateStr}
                  onClick={(e) => openDayMenu(e, dateStr)}
                  sx={{
                    minHeight: 82,
                    p: 0.75,
                    borderRadius: 2.5,
                    cursor: actionsEnabled ? 'pointer' : 'default',
                    transition: 'background-color 120ms',
                    '&:hover': actionsEnabled ? { bgcolor: 'action.hover' } : {},
                  }}
                >
                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                    <Box
                      className="day-num"
                      sx={{
                        width: 24,
                        height: 24,
                        display: 'grid',
                        placeItems: 'center',
                        borderRadius: '50%',
                        fontSize: 12,
                        fontWeight: isToday ? 700 : 500,
                        color: isToday ? '#fff' : isWeekend ? 'text.disabled' : 'text.primary',
                        bgcolor: isToday ? 'primary.main' : 'transparent',
                        transition: 'background-color 120ms',
                      }}
                    >
                      {d}
                    </Box>
                    {att && (
                      <Tooltip title={att.replace('_', ' ')}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: ATTENDANCE_DOT[att] }} />
                      </Tooltip>
                    )}
                  </Stack>
                  <Stack spacing={0.4} mt={0.5}>
                    {dayEvents.slice(0, 2).map((e, idx) => (
                      <Tooltip key={idx} title={`${e.title}${e.detail ? ` (${e.detail})` : ''}`}>
                        <Box
                          sx={{
                            fontSize: 10,
                            fontWeight: 600,
                            lineHeight: 1.4,
                            px: 0.6,
                            borderRadius: 1,
                            color: e.color ?? '#475569',
                            bgcolor: `${e.color ?? '#64748b'}1f`,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {e.title}
                        </Box>
                      </Tooltip>
                    ))}
                    {dayEvents.length > 2 && (
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10, pl: 0.3 }}>
                        +{dayEvents.length - 2} more
                      </Typography>
                    )}
                  </Stack>
                </Box>
              );
            })}
          </Box>
          <Stack direction="row" spacing={2} mt={2} flexWrap="wrap" useFlexGap>
            <LegendDot color="#16a34a" label="Holiday / Present" />
            <LegendDot color="#4f46e5" label="Approved leave" />
            <LegendDot color="#d97706" label="Pending leave" />
            {employeeId && <LegendDot color="#e11d48" label="Absent" />}
          </Stack>
        </>
      )}

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={closeMenu}>
        <Box sx={{ px: 2, py: 0.5 }}>
          <Typography variant="caption" color="text.secondary">
            {selectedDate}
          </Typography>
        </Box>
        <MenuItem onClick={() => { closeMenu(); setLeaveOpen(true); }}>
          <ListItemIcon>
            <EventNoteIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Apply leave</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { closeMenu(); setRegOpen(true); }}>
          <ListItemIcon>
            <EditCalendarIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Regularize</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { closeMenu(); setWfhOpen(true); }}>
          <ListItemIcon>
            <HomeWorkIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Work from home</ListItemText>
        </MenuItem>
      </Menu>

      <ApplyLeaveDialog
        open={leaveOpen}
        defaultEmployeeId={employeeId}
        defaultStartDate={selectedDate ?? undefined}
        defaultEndDate={selectedDate ?? undefined}
        onClose={() => setLeaveOpen(false)}
      />
      <RegularizeDialog
        open={regOpen}
        employeeId={employeeId}
        defaultDate={selectedDate ?? undefined}
        onClose={() => setRegOpen(false)}
      />
      <WfhDialog
        open={wfhOpen}
        employeeId={employeeId}
        defaultDate={selectedDate ?? undefined}
        onClose={() => setWfhOpen(false)}
      />

      <AddHolidayDialog open={addOpen} defaultDate={todayStr} onClose={() => setAddOpen(false)} />
    </Paper>
  );
}
