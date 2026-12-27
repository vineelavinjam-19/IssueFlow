import mongoose, { Schema, model } from 'mongoose';
import { 
  TicketCategory, 
  TicketPriority, 
  TicketStatus, 
  PRIORITY_SLA_HOURS,
} from '../config/constants';

export interface ITicket {
  _id?: any;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  assignee: any;
  reporter: any;
  dueAt: Date;
  originalDueAt: Date;
  resolvedAt: Date | null;
  closedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ticketSchema = new Schema({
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

ticketSchema.pre('save', function () {
  if (this.isNew) {
    const slaHours = PRIORITY_SLA_HOURS[this.priority as TicketPriority];
    const dueAt = new Date(this.createdAt);
    dueAt.setHours(dueAt.getHours() + slaHours);
    this.dueAt = dueAt;
    this.originalDueAt = dueAt;
  }
  this.updatedAt = new Date();
  
});

ticketSchema.methods.recalculateDueAt = function (newPriority: TicketPriority) {
  const slaHours = PRIORITY_SLA_HOURS[newPriority];
  const dueAt = new Date(this.createdAt);
  dueAt.setHours(dueAt.getHours() + slaHours);
  this.dueAt = dueAt;
  // originalDueAt preserved from initial creation
};

const Ticket = model('Ticket', ticketSchema);
export default Ticket;