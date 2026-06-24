import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import {
  SupportTicketAttachment,
  SupportTicketAttachmentSchemaDefinition,
} from './support-ticket-attachment.embedded';

export type SupportTicketMessageDocument = SupportTicketMessage & Document;

@Schema({ timestamps: true })
export class SupportTicketMessage {
  @Prop({ type: Types.ObjectId, ref: 'SupportTicket', required: true })
  ticket: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Business' })
  business?: Types.ObjectId;

  @Prop({
    enum: ['business', 'provider', 'support', 'system', 'unknown'],
    default: 'unknown',
  })
  senderType: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  senderUser?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Customer' })
  senderCustomer?: Types.ObjectId;

  @Prop({ required: true })
  message: string;

  @Prop({ default: false })
  isInternal: boolean;

  @Prop({ type: [SupportTicketAttachmentSchemaDefinition], default: [] })
  attachments?: SupportTicketAttachment[];
}

export const SupportTicketMessageSchema =
  SchemaFactory.createForClass(SupportTicketMessage);

SupportTicketMessageSchema.index({ ticket: 1, createdAt: 1 });
SupportTicketMessageSchema.index({ business: 1, createdAt: -1 });
SupportTicketMessageSchema.index({ senderCustomer: 1, createdAt: -1 });
SupportTicketMessageSchema.index({ senderUser: 1, createdAt: -1 });
