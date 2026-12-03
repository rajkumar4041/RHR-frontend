import { useMemo, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import PersonIcon from '@mui/icons-material/PersonOutline';
import AddIcon from '@mui/icons-material/Add';
import { useOrgChart, type OrgNode } from './orgApi';
import { AddDepartmentDialog } from '@/features/employees/AddDepartmentDialog';
import { useHasAnyRole } from '@/features/auth/useRoles';

type View = 'team' | 'company';

/** Finds a node and its parent by employee id. */
function findWithParent(
  roots: OrgNode[],
  id: string,
  parent: OrgNode | null = null,
): { node: OrgNode; parent: OrgNode | null } | null {
  for (const n of roots) {
    if (n.employeeId === id) return { node: n, parent };
    const found = findWithParent(n.reports, id, n);
    if (found) return found;
  }
  return null;
}

export function MyTeamPage() {
  const hasAnyRole = useHasAnyRole();
  const canAddDepartment = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'RECRUITER');
  // Only company-wide-visibility roles may see the whole org hierarchy.
  const canSeeWholeCompany = hasAnyRole('COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE');

  const { data, isLoading } = useOrgChart();
  const [view, setView] = useState<View>('team');
  const [addDeptOpen, setAddDeptOpen] = useState(false);

  const roots = data?.roots ?? [];
  const meId = data?.meId ?? null;

  // Locate the current user in the tree once, and derive their team from it.
  const me = useMemo(() => (meId ? findWithParent(roots, meId) : null), [roots, meId]);
  // Does the user actually have a team (a manager or any reports)?
  const hasTeam = Boolean(me?.parent) || (me?.node.reports.length ?? 0) > 0;

  // "My team" = my manager's subtree (so I see peers), or my own subtree if I'm at the top.
  const teamRoots = useMemo<OrgNode[]>(() => {
    if (!me) return roots;
    return [me.parent ?? me.node];
  }, [roots, me]);

  // Whole-company roles see the full chart; if they have no team assigned yet,
  // fall back to the whole company instead of an empty "just me" view.
  const showToggle = canSeeWholeCompany && Boolean(meId) && hasTeam;
  const whole = canSeeWholeCompany && (view === 'company' || !meId || !hasTeam);
  const shown = whole ? roots : teamRoots;

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
      >
        <Box>
          <Typography variant="h4">My Team</Typography>
          <Typography color="text.secondary">Your reporting line and the people around you.</Typography>
        </Box>
        <Stack direction="row" spacing={1.5} alignItems="center">
          {showToggle && (
            <ToggleButtonGroup
              size="small"
              exclusive
              value={view}
              onChange={(_, v) => v && setView(v)}
            >
              <ToggleButton value="team">My team</ToggleButton>
              <ToggleButton value="company">Whole company</ToggleButton>
            </ToggleButtonGroup>
          )}
          {canAddDepartment && (
            <Button variant="outlined" startIcon={<AddIcon />} onClick={() => setAddDeptOpen(true)}>
              Add department
            </Button>
          )}
        </Stack>
      </Stack>

      <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, p: 3 }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : shown.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">
              No reporting structure yet. Set an employee's reporting manager to build the chart.
            </Typography>
          </Box>
        ) : (
          <Box sx={{ overflowX: 'auto', pb: 1 }}>
            <Box component="ul" sx={TREE_SX}>
              {shown.map((n) => (
                <TreeNode key={n.employeeId} node={n} />
              ))}
            </Box>
          </Box>
        )}
      </Paper>

      <AddDepartmentDialog open={addDeptOpen} onClose={() => setAddDeptOpen(false)} />
    </Stack>
  );
}

function TreeNode({ node }: { node: OrgNode }) {
  return (
    <Box component="li">
      <Box className="node">
        <NodeCard node={node} />
      </Box>
      {node.reports.length > 0 && (
        <Box component="ul">
          {node.reports.map((c) => (
            <TreeNode key={c.employeeId} node={c} />
          ))}
        </Box>
      )}
    </Box>
  );
}

function NodeCard({ node }: { node: OrgNode }) {
  return (
    <Paper
      elevation={0}
      sx={{
        display: 'inline-block',
        minWidth: 170,
        maxWidth: 200,
        p: 1.5,
        borderRadius: 2,
        border: '2px solid',
        borderColor: node.isMe ? 'primary.main' : 'divider',
        bgcolor: node.isMe ? 'action.selected' : 'background.paper',
        textAlign: 'center',
      }}
    >
      <Stack alignItems="center" spacing={0.5}>
        <Avatar sx={{ width: 36, height: 36, bgcolor: node.isMe ? 'primary.main' : 'action.selected' }}>
          <PersonIcon fontSize="small" />
        </Avatar>
        <Typography variant="body2" fontWeight={700} noWrap sx={{ maxWidth: 180 }}>
          {node.name}
        </Typography>
        <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 180 }}>
          {node.jobPosition ?? '—'}
        </Typography>
        {node.departmentName && (
          <Chip size="small" variant="outlined" label={node.departmentName} sx={{ height: 20 }} />
        )}
        {node.isMe && <Chip size="small" color="primary" label="You" sx={{ height: 20 }} />}
      </Stack>
    </Paper>
  );
}

// Classic top-down CSS tree with connector lines between a node and its reports.
const TREE_SX = {
  display: 'flex',
  justifyContent: 'center',
  listStyle: 'none',
  m: 0,
  p: 0,
  pt: 0,
  '& ul': {
    position: 'relative',
    display: 'flex',
    justifyContent: 'center',
    listStyle: 'none',
    m: 0,
    p: 0,
    pt: 3,
  },
  '& li': {
    position: 'relative',
    listStyle: 'none',
    px: 1,
    pt: 3,
    textAlign: 'center',
  },
  '& li::before, & li::after': {
    content: '""',
    position: 'absolute',
    top: 0,
    right: '50%',
    borderTop: '1px solid',
    borderColor: 'divider',
    width: '50%',
    height: '24px',
  },
  '& li::after': {
    right: 'auto',
    left: '50%',
    borderLeft: '1px solid',
    borderColor: 'divider',
  },
  '& li:only-child::before, & li:only-child::after': { display: 'none' },
  '& li:only-child': { pt: 0 },
  '& li:first-of-type::before, & li:last-of-type::after': { border: 0 },
  '& li:last-of-type::before': {
    borderRight: '1px solid',
    borderColor: 'divider',
    borderTopRightRadius: '6px',
  },
  '& li:first-of-type::after': { borderTopLeftRadius: '6px' },
  '& ul ul::before': {
    content: '""',
    position: 'absolute',
    top: 0,
    left: '50%',
    borderLeft: '1px solid',
    borderColor: 'divider',
    width: 0,
    height: '24px',
  },
  '& .node': { display: 'inline-block' },
} as const;
