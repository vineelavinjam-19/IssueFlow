import mongoose, { Schema, model } from 'mongoose';
import { ActivityAction } from '../config/constants';

export interface IActivity {
  _id?: any;
  ticket: any;
  user: any;
  action: string;
  fieldChanged?: string;
  oldValue?: any;
  newValue?: any;
  metadata?: Record<string, any>;
  createdAt: Date;
}

const activitySchema = new Schema({
  ticket: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, enum: Object.values(ActivityAction), required: true },
  fieldChanged: { type: String },
  oldValue: { type: Schema.Types.Mixed },
  newValue: { type: Schema.Types.Mixed },
  metadata: { type: Schema.Types.Mixed, default: {} },
  createdAt: { type: Date, default: Date.now },
});

const Activity = model('Activity', activitySchema);
export default Activity;