import { asyncHandler } from '../middleware/asyncHandler';
import { Router } from 'express';
import {
  createTicket,
  getTickets,
  getTicket,
  updateTicket,
  assignTicket,
  changeTicketStatus,
  deleteTicket,
  getStats,
  getActivities,
} from '../controllers/ticketController';
import { requireAuth, requireAdmin } from '../middleware/auth';

import { validateRequest } from '../middleware/validate';
import {
  createTicketSchema,
  updateTicketSchema,
  assignTicketSchema,
  changeStatusSchema
} from '../validators/ticket';

const router = Router();

router.get('/stats', requireAuth, asyncHandler(getStats));
router.get('/', requireAuth, asyncHandler(getTickets));
router.post('/', requireAuth, validateRequest(createTicketSchema), asyncHandler(createTicket));

router.get('/:id', requireAuth, asyncHandler(getTicket));
router.patch('/:id', requireAuth, validateRequest(updateTicketSchema), asyncHandler(updateTicket));
router.post('/:id/assign', requireAuth, requireAdmin, validateRequest(assignTicketSchema), asyncHandler(assignTicket));
router.post('/:id/status', requireAuth, requireAdmin, validateRequest(changeStatusSchema), asyncHandler(changeTicketStatus));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(deleteTicket));
router.get('/:id/activities', requireAuth, asyncHandler(getActivities));

export default router;
