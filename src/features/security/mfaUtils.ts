/** Trigger a download of the recovery codes as a .txt file. */
export function downloadRecoveryCodes(codes: string[], accountEmail?: string) {
  const header = [
    'RHR HRMS — two-factor recovery codes',
    accountEmail ? `Account: ${accountEmail}` : '',
    'Each code works once. Keep them somewhere safe and private.',
    '',
  ]
    .filter(Boolean)
    .join('\n');
  const content = `${header}\n${codes.join('\n')}\n`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'rhr-recovery-codes.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
