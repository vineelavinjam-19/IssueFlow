import { TicketPriority } from './constants';

export const SLA_HOURS: Record<TicketPriority, number> = {
  [TicketPriority.CRITICAL]: 2,
  [TicketPriority.HIGH]: 8,
  [TicketPriority.MEDIUM]: 24,
  [TicketPriority.LOW]: 72,
};