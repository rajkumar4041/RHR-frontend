import { useMemo, useState } from 'react';
import { Chip, Stack, TextField } from '@mui/material';
import type { Period } from './platformApi';

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** The quick presets, computed relative to today. */
function buildPresets() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const u = (yy: number, mm: number, dd: number) => iso(new Date(Date.UTC(yy, mm, dd)));
  return [
    { key: 'month', label: 'This month', period: { from: u(y, m, 1), to: u(y, m + 1, 0) } },
    { key: 'lastMonth', label: 'Last month', period: { from: u(y, m - 1, 1), to: u(y, m, 0) } },
    { key: 'year', label: 'This year', period: { from: u(y, 0, 1), to: u(y, 11, 31) } },
    { key: 'all', label: 'All time', period: {} as Period },
  ];
}

export interface PeriodFilterProps {
  value: Period;
  onChange: (period: Period) => void;
}

export function PeriodFilter({ value, onChange }: PeriodFilterProps) {
  const presets = useMemo(buildPresets, []);
  const thisYear = new Date().getFullYear();
  const years = useMemo(() => Array.from({ length: 6 }, (_, i) => thisYear - i), [thisYear]);
  const [mode, setMode] = useState<'month' | 'lastMonth' | 'year' | 'all' | 'custom' | 'byYear'>('month');

  const pickPreset = (p: (typeof presets)[number]) => {
    setMode(p.key as typeof mode);
    onChange(p.period);
  };

  const pickYear = (yy: number) => {
    setMode('byYear');
    onChange({ from: `${yy}-01-01`, to: `${yy}-12-31` });
  };

  return (
    <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
      {presets.map((p) => (
        <Chip
          key={p.key}
          label={p.label}
          color={mode === p.key ? 'primary' : 'default'}
          variant={mode === p.key ? 'filled' : 'outlined'}
          onClick={() => pickPreset(p)}
        />
      ))}

      <TextField
        select
        size="small"
        label="Year"
        value={mode === 'byYear' && value.from ? value.from.slice(0, 4) : ''}
        onChange={(e) => pickYear(Number(e.target.value))}
        sx={{ minWidth: 110 }}
        SelectProps={{ native: true }}
        InputLabelProps={{ shrink: true }}
      >
        <option value="" disabled />
        {years.map((yy) => (
          <option key={yy} value={yy}>
            {yy}
          </option>
        ))}
      </TextField>

      <TextField
        type="date"
        size="small"
        label="From"
        value={value.from ?? ''}
        onChange={(e) => {
          setMode('custom');
          onChange({ from: e.target.value || null, to: value.to ?? null });
        }}
        InputLabelProps={{ shrink: true }}
      />
      <TextField
        type="date"
        size="small"
        label="To"
        value={value.to ?? ''}
        onChange={(e) => {
          setMode('custom');
          onChange({ from: value.from ?? null, to: e.target.value || null });
        }}
        InputLabelProps={{ shrink: true }}
      />
    </Stack>
  );
}

/** Default period = current calendar month. */
export function currentMonthPeriod(): Period {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  return { from: iso(new Date(Date.UTC(y, m, 1))), to: iso(new Date(Date.UTC(y, m + 1, 0))) };
}
