export enum UserRole {
  EMPLOYEE = 'employee',
  ADMIN = 'admin',
}

export enum TicketCategory {
  NETWORK = 'Network',
  SOFTWARE = 'Software',
  HARDWARE = 'Hardware',
  SECURITY = 'Security',
  OTHER = 'Other',
}

export enum TicketPriority {
  CRITICAL = 'Critical',
  HIGH = 'High',
  MEDIUM = 'Medium',
  LOW = 'Low',
}

export enum TicketStatus {
  OPEN = 'Open',
  IN_PROGRESS = 'In Progress',
  RESOLVED = 'Resolved',
  CLOSED = 'Closed',
}

export enum ActivityAction {
  CREATED = 'created',
  UPDATED = 'updated',
  STATUS_CHANGED = 'status_changed',
  PRIORITY_CHANGED = 'priority_changed',
  ASSIGNED = 'assigned',
}

export const PRIORITY_SLA_HOURS: Record<TicketPriority, number> = {
  [TicketPriority.CRITICAL]: 2,
  [TicketPriority.HIGH]: 8,
  [TicketPriority.MEDIUM]: 24,
  [TicketPriority.LOW]: 72,
};