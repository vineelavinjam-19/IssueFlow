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

const router = Router();

// Individual ticket routes
router.get('/:id', requireAuth, getTicket);
router.patch('/:id', requireAuth, updateTicket);
router.post('/:id/assign', requireAuth, requireAdmin, assignTicket);
router.post('/:id/status', requireAuth, requireAdmin, changeTicketStatus);
router.delete('/:id', requireAuth, requireAdmin, deleteTicket);
router.get('/:id/activities', requireAuth, getActivities);

// Collection routes
router.get('/', requireAuth, getTickets);
router.get('/stats', requireAuth, getStats);

export default router;