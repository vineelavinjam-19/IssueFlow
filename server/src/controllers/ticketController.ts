import { Request, Response } from 'express';
import Ticket from '../models/Ticket';
import Activity from '../models/Activity';
import { ActivityAction } from '../config/constants';
import { getSlaHours } from '../config/sla';

export const createTicket = async (req: Request, res: Response) => {
  const { title, description, category, priority } = req.body;
  const user = (req as any).user;

  const slaHours = getSlaHours(priority as any);
  const createdAt = new Date();
  const dueAt = new Date(createdAt.getTime() + slaHours * 3600000);

  const ticket = await Ticket.create({
    title,
    description,
    category,
    priority,
    reporter: user._id,
    dueAt,
    originalDueAt: dueAt,
    createdAt,
  });

  await Activity.create({
    ticket: ticket._id.toString(),
    user: user._id,
    action: ActivityAction.CREATED,
    newValue: { title, description, category, priority },
  });

  res.status(201).json({ success: true, data: { ticket } });
};

export const getTickets = async (req: Request, res: Response) => {
  const { page, limit, search, status, priority, category, assigneeId } = req.query;
  const user = (req as any).user;

  const filter: any = {};
  if (user.role === 'employee') {
    filter.$or = [{ reporter: user._id }, { assignee: user._id }];
  }
  if (search) {
    const escapedSearch = String(search).replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
    filter.$and = [{
      $or: [
        { title: { $regex: escapedSearch, $options: 'i' } },
        { description: { $regex: escapedSearch, $options: 'i' } },
      ],
    }];
  }

  if (status) filter.status = status as string;
  if (priority) filter.priority = priority as string;
  if (category) filter.category = category as string;
  if (assigneeId) filter.assignee = assigneeId;

  const pageNum = parseInt(page as string) || 1;
  const limitNum = parseInt(limit as string) || 20;
  const skip = (pageNum - 1) * limitNum;

  const tickets = await Ticket.find(filter)
    .populate('reporter', 'name email role')
    .populate('assignee', 'name email role')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limitNum);

  const total = await Ticket.countDocuments(filter);

  res.json({
    success: true,
    data: {
      tickets,
      pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
    },
  });
};

export const getTicket = async (req: Request, res: Response) => {
  const { id } = req.params;
  const user = (req as any).user;

  const ticket = await Ticket.findById(id)
    .populate('reporter', 'name email role')
    .populate('assignee', 'name email role');

  if (!ticket) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Ticket not found' } });
  }

  if (user.role === 'employee') {
    const ticketDoc = ticket as unknown as { reporter: any; assignee: any };
    const createdBy = ticketDoc.reporter._id?.toString() || ticketDoc.reporter.toString();
    const assignedTo = ticketDoc.assignee ? ticketDoc.assignee._id?.toString() || ticketDoc.assignee.toString() : null;
    if (createdBy !== user._id.toString() && assignedTo !== user._id.toString()) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'You can only access tickets you created or are assigned to' } });
    }
  }

  res.json({ success: true, data: { ticket } });
};

export const updateTicket = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { title, description, category, priority, status } = req.body;
  const user = (req as any).user;

  const ticket = await Ticket.findById(id);
  if (!ticket) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Ticket not found' } });
  }

  if (user.role === 'employee') {
    const ticketDoc = ticket as unknown as { reporter: any; assignee: any };
    const createdBy = ticketDoc.reporter._id?.toString() || ticketDoc.reporter.toString();
    const assignedTo = ticketDoc.assignee ? ticketDoc.assignee._id?.toString() || ticketDoc.assignee.toString() : null;
    if (createdBy !== user._id.toString() && assignedTo !== user._id.toString()) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'You can only update tickets you created or are assigned to' } });
    }
    if (priority || status) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Only admins can change priority or status' } });
    }
  }

  const previousValues: Record<string, any> = {};
  if (title !== undefined) previousValues.title = ticket.title;
  if (description !== undefined) previousValues.description = ticket.description;
  if (category !== undefined) previousValues.category = ticket.category;
  if (priority !== undefined) previousValues.priority = ticket.priority;
  if (status !== undefined) previousValues.status = ticket.status;

  if (priority !== undefined && priority !== ticket.priority) {
    const slaHours = getSlaHours(priority as any);
    previousValues.dueAt = ticket.dueAt;
    const dueAt = new Date(ticket.createdAt.getTime() + slaHours * 3600000);
    ticket.dueAt = dueAt;
    // originalDueAt preserved from initial creation
  }

  if (title !== undefined) ticket.title = title;
  if (description !== undefined) ticket.description = description;
  if (category !== undefined) ticket.category = category;
  if (priority !== undefined) ticket.priority = priority;
  if (status !== undefined) ticket.status = status;

  if (status === 'Resolved') ticket.resolvedAt = new Date();
  if (status === 'Closed') ticket.closedAt = new Date();

  await ticket.save();

  await Activity.create({
    ticket: ticket._id.toString(),
    user: user._id,
    action: ActivityAction.UPDATED,
    fieldChanged: 'ticket',
    oldValue: previousValues,
    newValue: { title, description, category, priority, status, dueAt: ticket.dueAt },
  });

  res.json({ success: true, data: { ticket } });
};

export const assignTicket = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { assigneeId } = req.body;
  const user = (req as any).user;

  if (user.role !== 'admin') {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Only admins can assign tickets' } });
  }

  const ticket = await Ticket.findById(id);
  if (!ticket) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Ticket not found' } });
  }

  const previousAssignee = ticket.assignee;
  ticket.assignee = assigneeId;
  await ticket.save();

  await Activity.create({
    ticket: ticket._id.toString(),
    user: user._id,
    action: ActivityAction.ASSIGNED,
    fieldChanged: 'assignee',
    oldValue: previousAssignee,
    newValue: assigneeId,
  });

  const updated = await Ticket.findById(id).populate('reporter', 'name email role').populate('assignee', 'name email role');
  res.json({ success: true, data: { ticket: updated } });
};

export const changeTicketStatus = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  const user = (req as any).user;

  if (user.role !== 'admin') {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Only admins can change ticket status' } });
  }

  const ticket = await Ticket.findById(id);
  if (!ticket) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Ticket not found' } });
  }

  const previousStatus = ticket.status;
  ticket.status = status;
  if (status === 'Resolved') ticket.resolvedAt = new Date();
  if (status === 'Closed') ticket.closedAt = new Date();
  await ticket.save();

  await Activity.create({
    ticket: ticket._id.toString(),
    user: user._id,
    action: ActivityAction.STATUS_CHANGED,
    fieldChanged: 'status',
    oldValue: previousStatus,
    newValue: status,
  });

  const updated = await Ticket.findById(id).populate('reporter', 'name email role').populate('assignee', 'name email role');
  res.json({ success: true, data: { ticket: updated } });
};

export const deleteTicket = async (req: Request, res: Response) => {
  const { id } = req.params;
  const user = (req as any).user;

  if (user.role !== 'admin') {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Only admins can delete tickets' } });
  }

  const ticket = await Ticket.findById(id);
  if (!ticket) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Ticket not found' } });
  }

  await Ticket.deleteOne({ _id: id as string });
  await Activity.deleteMany({ ticket: id });
  res.json({ success: true, message: 'Ticket deleted' });
};

export const getStats = async (req: Request, res: Response) => {
  const user = (req as any).user;
  const now = new Date();

  const matchFilter: any = {};
  if (user.role === 'employee') {
    matchFilter.$or = [{ reporter: user._id }, { assignee: user._id }];
  }

  const tickets = await Ticket.find(matchFilter);
  const stats = {
    total: tickets.length,
    open: tickets.filter((t) => t.status === 'Open').length,
    inProgress: tickets.filter((t) => t.status === 'In Progress').length,
    resolved: tickets.filter((t) => t.status === 'Resolved').length,
    closed: tickets.filter((t) => t.status === 'Closed').length,
    critical: tickets.filter((t) => t.priority === 'Critical').length,
    high: tickets.filter((t) => t.priority === 'High').length,
    medium: tickets.filter((t) => t.priority === 'Medium').length,
    low: tickets.filter((t) => t.priority === 'Low').length,
    overdue: tickets.filter((t) => {
      if (['Resolved', 'Closed'].includes(t.status)) return false;
      return new Date(t.dueAt) < now;
    }).length,
    myTickets: tickets.filter((t) => t.reporter._id?.toString() === user._id.toString() || (t.assignee && t.assignee._id?.toString() === user._id.toString())).length,
  };

  res.json({ success: true, data: { stats } });
};

export const getActivities = async (req: Request, res: Response) => {
  const { id } = req.params;
  const user = (req as any).user;

  const ticket = await Ticket.findById(id);
  if (!ticket) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Ticket not found' } });
  }

  if (user.role === 'employee') {
    const ticketDoc = ticket as unknown as { reporter: any; assignee: any };
    const createdBy = ticketDoc.reporter._id?.toString() || ticketDoc.reporter.toString();
    const assignedTo = ticketDoc.assignee ? ticketDoc.assignee._id?.toString() || ticketDoc.assignee.toString() : null;
    if (createdBy !== user._id.toString() && assignedTo !== user._id.toString()) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'You can only access tickets you created or are assigned to' } });
    }
  }

  const activities = await Activity.find({ ticket: id }).populate('user', 'name email role').sort({ createdAt: -1 });
  res.json({ success: true, data: { activities } });
};