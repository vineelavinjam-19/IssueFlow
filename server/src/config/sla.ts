import { TicketPriority, PRIORITY_SLA_HOURS } from './constants';

export const getSlaHours = (priority: TicketPriority): number => {
  return PRIORITY_SLA_HOURS[priority];
};
