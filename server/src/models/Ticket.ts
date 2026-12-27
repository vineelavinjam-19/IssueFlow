import mongoose, { Schema, model, Document } from 'mongoose';
import { 
  TicketCategory, 
  TicketPriority, 
  TicketStatus, 
  PRIORITY_SLA_HOURS,
} from '../config/constants';

export interface ITicket extends Document {
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  assignee: string | null;
  reporter: string;
  dueAt: Date;
  originalDueAt: Date;
  resolvedAt: Date | null;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ticketSchema = new Schema<ITicket>({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, enum: Object.values(TicketCategory), required: true },
  priority: { type: String, enum: Object.values(TicketPriority), required: true, default: TicketPriority.MEDIUM },
  status: { type: String, enum: Object.values(TicketStatus), required: true, default: TicketStatus.OPEN },
  assignee: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  reporter: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  dueAt: { type: Date, required: true },
  originalDueAt: { type: Date, required: true },
  resolvedAt: { type: Date, default: null },
  closedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

ticketSchema.index({ status: 1, priority: 1, dueAt: 1 });
ticketSchema.index({ reporter: 1, createdAt: -1 });
ticketSchema.index({ assignee: 1, status: 1 });

ticketSchema.pre('save', function (next) {
  if (this.isNew) {
    const slaHours = PRIORITY_SLA_HOURS[this.priority as TicketPriority];
    const dueAt = new Date(this.createdAt);
    dueAt.setHours(dueAt.getHours() + slaHours);
    this.dueAt = dueAt;
    this.originalDueAt = dueAt;
  }
  this.updatedAt = new Date();
  next();
});

ticketSchema.methods.recalculateDueAt = function (newPriority: TicketPriority) {
  const slaHours = PRIORITY_SLA_HOURS[newPriority];
  const dueAt = new Date(this.createdAt);
  dueAt.setHours(dueAt.getHours() + slaHours);
  this.dueAt = dueAt;
  // originalDueAt preserved from initial creation
};

const Ticket = model<ITicket>('Ticket', ticketSchema);
export default Ticket;