import { useMemo } from 'react';
import { Autocomplete, TextField } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface Props {
  options: SelectOption[];
  /** String value; numbers are accepted (and coerced) so Formik spreads work. */
  value: string | number;
  /**
   * Called with a synthetic event `{ target: { name, value } }` so Formik's
   * handleChange and plain `(e) => setX(e.target.value)` handlers keep working
   * unchanged. Typed loosely to stay drop-in for `{...formik-field}` spreads.
   */
  onChange: (e: any) => void;
  name?: string;
  label?: string;
  placeholder?: string;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  disabled?: boolean;
  error?: boolean;
  helperText?: React.ReactNode;
  onBlur?: (e: any) => void;
  sx?: SxProps<Theme>;
  /** Hide the clear (X) button — use for required fields. */
  disableClearable?: boolean;
}

/**
 * A searchable single-select built on MUI Autocomplete, shaped to drop in for
 * `<TextField select>`. Pass `options` instead of `<MenuItem>` children; the
 * value is the option's string `value`.
 */
export function SearchSelect({
  options,
  value,
  onChange,
  name = '',
  label,
  placeholder,
  size = 'small',
  fullWidth,
  disabled,
  error,
  helperText,
  onBlur,
  sx,
  disableClearable,
}: Props) {
  const current = String(value ?? '');
  const selected = useMemo(
    () => options.find((o) => o.value === current) ?? null,
    [options, current],
  );

  return (
    <Autocomplete
      options={options}
      value={selected}
      disabled={disabled}
      fullWidth={fullWidth}
      size={size}
      sx={sx}
      disableClearable={disableClearable}
      getOptionLabel={(o) => o.label}
      getOptionDisabled={(o) => Boolean(o.disabled)}
      isOptionEqualToValue={(o, v) => o.value === v.value}
      onChange={(_, option) => onChange({ target: { name, value: option ? option.value : '' } })}
      onBlur={() => onBlur?.({ target: { name } })}
      renderInput={(params) => (
        <TextField
          {...params}
          name={name}
          label={label}
          placeholder={placeholder}
          error={error}
          helperText={helperText}
        />
      )}
    />
  );
}
