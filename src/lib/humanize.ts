/** Turn an enum-style constant into a readable label, e.g. HALF_DAY -> "Half day". */
export function humanize(value: string): string {
  if (!value) return value;
  const lower = value.toLowerCase().replace(/_/g, ' ');
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}
