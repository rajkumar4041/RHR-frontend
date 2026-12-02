import { SearchSelect } from '@/components/SearchSelect';
import { humanize } from '@/lib/humanize';
import { useUpdateTicketStatus } from './helpdeskApi';
import { TICKET_STATUSES, type Ticket, type TicketStatus } from '@/types/helpdesk';

interface Props {
  ticket: Ticket;
  disabled?: boolean;
}

/** Inline status changer bound to a single ticket row. */
export function TicketStatusSelect({ ticket, disabled }: Props) {
  const update = useUpdateTicketStatus(ticket.id);

  return (
    <SearchSelect
      size="small"
      disableClearable
      value={ticket.status}
      disabled={disabled || update.isPending}
      onChange={(e) => update.mutate({ status: e.target.value as TicketStatus })}
      sx={{ minWidth: 160 }}
      options={TICKET_STATUSES.map((s) => ({ value: s, label: humanize(s) }))}
    />
  );
}
