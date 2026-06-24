import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import {
  SupportTicketAttachment,
  SupportTicketAttachmentSchemaDefinition,
} from './support-ticket-attachment.embedded';

export type SupportTicketDocument = SupportTicket & Document;

@Schema({ timestamps: true })
export class SupportTicket {
  @Prop({ type: Types.ObjectId, ref: 'Business' })
  business?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Customer' })
  customer?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Conversation' })
  conversation?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reportedByUser?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Member' })
  reportedByMember?: Types.ObjectId;

  @Prop({
    enum: ['business', 'provider', 'internal'],
    default: 'business',
  })
  reportedByType: string;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({
    enum: [
      'wrong_service',
      'wrong_time',
      'wrong_provider',
      'bad_response',
      'booking_failed',
      'payment_issue',
      'calendar_sync',
      'dashboard_issue',
      'other',
    ],
    default: 'other',
  })
  issueType: string;

  @Prop({
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  })
  severity: string;

  @Prop({
    enum: ['open', 'reviewing', 'resolved', 'closed'],
    default: 'open',
  })
  status: string;

  @Prop({ type: [String], default: [] })
  tags?: string[];

  @Prop()
  sourcePage?: string;

  @Prop({ type: Object, default: {} })
  context?: Record<string, unknown>;

  @Prop({
    type: [
      {
        note: { type: String, required: true },
        createdBy: { type: Types.ObjectId, ref: 'User' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    default: [],
  })
  internalNotes?: Array<{
    note: string;
    createdBy?: Types.ObjectId;
    createdAt: Date;
  }>;

  @Prop({ type: [SupportTicketAttachmentSchemaDefinition], default: [] })
  attachments?: SupportTicketAttachment[];
}

export const SupportTicketSchema =
  SchemaFactory.createForClass(SupportTicket);

SupportTicketSchema.index({ business: 1, status: 1, createdAt: -1 });
SupportTicketSchema.index({ business: 1, reportedByUser: 1, createdAt: -1 });
SupportTicketSchema.index({
  business: 1,
  reportedByMember: 1,
  createdAt: -1,
});
SupportTicketSchema.index({ customer: 1, createdAt: -1 });
SupportTicketSchema.index({ conversation: 1, createdAt: -1 });
SupportTicketSchema.index({ status: 1, severity: 1, createdAt: -1 });
SupportTicketSchema.index({ business: 1, tags: 1, createdAt: -1 });
SupportTicketSchema.index({ business: 1, sourcePage: 1, createdAt: -1 });
