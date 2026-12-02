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
import { useAttendance, usePunchesRange } from '@/features/attendance/attendanceApi';
import { RegularizeDialog } from '@/features/attendance/RegularizeDialog';
import { WfhDialog } from '@/features/attendance/WfhDialog';
import { ApplyLeaveDialog } from '@/features/leave/ApplyLeaveDialog';
import type { AttendanceRecord, AttendanceStatus } from '@/types/attendance';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

const ATTENDANCE_DOT: Record<AttendanceStatus, string> = {
  PRESENT: '#16a34a',
  ABSENT: '#e11d48',
  HALF_DAY: '#d97706',
  ON_LEAVE: '#a855f7',
};

const time = (v: string | null) =>
  v ? new Date(v).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'None';

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" spacing={1.5} justifyContent="space-between">
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
        {label}
      </Typography>
      <Typography variant="caption" sx={{ color: '#fff', fontWeight: 500 }}>
        {value}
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
  const firstWeekday = new Date(year, month, 1).getDay(); // Sunday = 0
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
  const { data: rangePunches } = usePunchesRange(from, to, employeeId);

  const attendanceByDate = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    if (employeeId) for (const r of attendance?.content ?? []) map.set(r.workDate, r);
    return map;
  }, [attendance, employeeId]);

  // All swipe times grouped by date, e.g. { '2026-12-01': ['11:08 am', '02:13 pm', ...] }
  const swipesByDate = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const p of rangePunches ?? []) {
      const list = map.get(p.workDate) ?? [];
      const t = new Date(p.punchAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).toLowerCase();
      // ⚡ marks a swipe pushed by a device (biometric/card/face machine).
      list.push(p.source === 'DEVICE' ? `${t} ⚡` : t);
      map.set(p.workDate, list);
    }
    return map;
  }, [rangePunches]);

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

  // Per-day status dot + tooltip content
  const dayMeta = (d: number, col: number) => {
    const dateStr = iso(year, month, d);
    const att = attendanceByDate.get(dateStr);
    const dayEvents = eventsOn(dateStr);
    const holiday = dayEvents.find((e) => e.type === 'HOLIDAY');
    const leave = dayEvents.find((e) => e.type === 'LEAVE');
    const isWeekend = col === 0 || col === 6;

    let dot = 'transparent';
    let dayType = 'None';
    if (att) {
      dot = ATTENDANCE_DOT[att.status];
      dayType = att.status.replace('_', ' ');
    } else if (leave) {
      dot = leave.color ?? '#a855f7';
      dayType = 'Leave';
    } else if (holiday) {
      dot = '#0ea5e9';
      dayType = 'Holiday';
    } else if (isWeekend) {
      dot = '#cbd5e1';
      dayType = 'Weekly off';
    }

    const swipes = swipesByDate.get(dateStr) ?? [];
    const actual = att?.checkIn
      ? `${time(att.checkIn)} to ${time(att.checkOut ?? null)}`
      : 'None';

    const tip = (
      <Box sx={{ p: 0.5, minWidth: 236, maxWidth: 260 }}>
        <Typography variant="caption" sx={{ color: '#fff', fontWeight: 700 }}>
          {new Date(year, month, d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
        </Typography>
        <Stack spacing={0.4} mt={0.75}>
          <InfoRow label="Day type" value={dayType} />
          <InfoRow label="Actual" value={actual} />
          <InfoRow label="Hours" value={att?.hoursWorked != null ? String(att.hoursWorked) : 'None'} />
          <InfoRow label="Leave status" value={leave ? (leave.detail ?? 'Applied') : 'None'} />
          {holiday && <InfoRow label="Holiday" value={holiday.title} />}
          <Box sx={{ pt: 0.5, mt: 0.25, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
              Raw swipes
            </Typography>
            <Typography variant="caption" sx={{ color: '#fff', display: 'block', fontWeight: 500 }}>
              {swipes.length ? swipes.join(', ') : 'None'}
            </Typography>
          </Box>
        </Stack>
      </Box>
    );
    return { dateStr, dot, tip };
  };

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, p: 2.25 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.25}>
        <Box>
          <Typography variant="subtitle1" fontWeight={700} sx={{ lineHeight: 1.1 }}>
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
          <IconButton size="small" onClick={() => shift(-1)} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}>
            <ChevronLeftIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={() => shift(1)} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}>
            <ChevronRightIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Stack>

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress size={26} />
        </Box>
      ) : (
        <>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5, mb: 0.5 }}>
            {WEEKDAYS.map((w) => (
              <Typography key={w} variant="caption" color="text.secondary" align="center" fontWeight={600}>
                {w}
              </Typography>
            ))}
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5 }}>
            {cells.map((d, i) => {
              if (d === null) return <Box key={`b${i}`} sx={{ height: 52 }} />;
              const col = i % 7;
              const { dateStr, dot, tip } = dayMeta(d, col);
              const isToday = dateStr === todayStr;
              return (
                <Tooltip key={dateStr} title={tip} arrow placement="right" disableInteractive>
                  <Stack
                    alignItems="center"
                    spacing={0.4}
                    onClick={(e) => openDayMenu(e, dateStr)}
                    sx={{ py: 0.5, cursor: actionsEnabled ? 'pointer' : 'default' }}
                  >
                    <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: dot }} />
                    <Box
                      sx={{
                        width: 30,
                        height: 30,
                        display: 'grid',
                        placeItems: 'center',
                        borderRadius: '50%',
                        fontSize: 12.5,
                        fontWeight: isToday ? 700 : 500,
                        color: isToday ? '#fff' : 'text.primary',
                        bgcolor: isToday ? 'primary.main' : 'transparent',
                        border: isToday ? 'none' : '1px solid',
                        borderColor: 'divider',
                        transition: 'background-color 120ms, border-color 120ms',
                        '&:hover': isToday ? {} : { borderColor: 'primary.main', bgcolor: 'action.hover' },
                      }}
                    >
                      {d}
                    </Box>
                  </Stack>
                </Tooltip>
              );
            })}
          </Box>
          <Stack direction="row" spacing={1.5} mt={1.75} flexWrap="wrap" useFlexGap>
            {[
              ['Present', '#16a34a'],
              ['Absent', '#e11d48'],
              ['Leave', '#a855f7'],
              ['Holiday', '#0ea5e9'],
              ['Weekly off', '#cbd5e1'],
            ].map(([label, color]) => (
              <Stack key={label} direction="row" spacing={0.5} alignItems="center">
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color }} />
                <Typography variant="caption" color="text.secondary">
                  {label}
                </Typography>
              </Stack>
            ))}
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
          <ListItemIcon><EventNoteIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Apply leave</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { closeMenu(); setRegOpen(true); }}>
          <ListItemIcon><EditCalendarIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Regularize</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { closeMenu(); setWfhOpen(true); }}>
          <ListItemIcon><HomeWorkIcon fontSize="small" /></ListItemIcon>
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
      <RegularizeDialog open={regOpen} employeeId={employeeId} defaultDate={selectedDate ?? undefined} onClose={() => setRegOpen(false)} />
      <WfhDialog open={wfhOpen} employeeId={employeeId} defaultDate={selectedDate ?? undefined} onClose={() => setWfhOpen(false)} />
      <AddHolidayDialog open={addOpen} defaultDate={todayStr} onClose={() => setAddOpen(false)} />
    </Paper>
  );
}
