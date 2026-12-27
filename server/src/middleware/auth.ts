import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { UserRole } from '../config/constants';

const JWT_SECRET = process.env.JWT_SECRET as string;

export interface AuthRequest extends Request {
  user?: {
    _id: string;
    name: string;
    email: string;
    role: UserRole;
  };
}

export const authenticateToken = async (
  token: string | undefined,
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!token) return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Access denied' } });

  try {
    const payload = jwt.verify(token, JWT_SECRET) as { id: string };
    const user = await User.findById(payload.id);
    if (!user) {
      return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } });
    }
    req.user = { _id: user._id.toString(), name: user.name, email: user.email, role: user.role };
    next();
  } catch (e) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } });
  }
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const token = req.headers.authorization?.split(' ')[1];
  return authenticateToken(token, req, res, next);
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== UserRole.ADMIN) {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Admin role required' } });
  }
  next();
};

// Middleware that authenticates and ensures access to a specific ticket.
// For employees: can only see tickets they created or are assigned to.
// For admins: full access.
export const requireTicketAccess = async (
  ticketId: string,
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  await requireAuth(req, res, next);

  if (!req.user) return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Access denied' } });

  if (req.user.role === UserRole.EMPLOYEE) {
    try {
      const Ticket = await import('../models/Ticket').then(m => m.default);
      const ticket = await Ticket.findById(ticketId).select('reporter assignee');
      if (!ticket) {
        return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Ticket not found' } });
      }
      const createdBy = ticket.reporter?.toString();
      const assignedTo = ticket.assignee?.toString();
      if (createdBy !== req.user._id && assignedTo !== req.user._id) {
        return res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'You can only access tickets you created or are assigned to' },
        });
      }
      next();
    } catch (e) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Ticket not found' } });
    }
  } else {
    next();
  }
};