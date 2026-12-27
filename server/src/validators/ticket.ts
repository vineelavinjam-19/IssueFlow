import { z } from 'zod';

export const createTicketSchema = z.object({
  title: z.string().min(2).max(100),
  description: z.string().min(5).max(1000),
  category: z.enum(['Network', 'Software', 'Hardware', 'Security', 'Other']),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']),
});

export const updateTicketSchema = z.object({
  title: z.string().min(2).max(100).optional(),
  description: z.string().min(5).max(1000).optional(),
  category: z.enum(['Network', 'Software', 'Hardware', 'Security', 'Other']).optional(),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']).optional(),
  status: z.enum(['Open', 'In Progress', 'Resolved', 'Closed']).optional(),
});

export const assignTicketSchema = z.object({
  assigneeId: z.string().min(1).max(24),
});

export const changeStatusSchema = z.object({
  status: z.enum(['Open', 'In Progress', 'Resolved', 'Closed']),
});

export const ticketQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  search: z.string().optional(),
  status: z.enum(['Open', 'In Progress', 'Resolved', 'Closed']).optional(),
  priority: z.enum(['Critical', 'High', 'Medium', 'Low']).optional(),
  category: z.enum(['Network', 'Software', 'Hardware', 'Security', 'Other']).optional(),
  assigneeId: z.string().optional(),
});