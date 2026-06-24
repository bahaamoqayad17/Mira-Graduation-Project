import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { AUDIT_OUTCOMES } from '../constants/audit.constants';

export type AuditLogDocument = AuditLog & Document;

@Schema({ timestamps: true })
export class AuditLog {
  @Prop({ type: Types.ObjectId, ref: 'Business', index: true })
  business?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', index: true })
  user?: Types.ObjectId;

  @Prop({
    enum: ['user', 'system'],
    required: true,
    index: true,
  })
  actorType: string;

  @Prop({ required: true, index: true })
  action: string;

  @Prop({ required: true, index: true })
  resource: string;

  @Prop({ required: true, index: true })
  resourceId: string;

  @Prop({ type: Object })
  before?: Record<string, unknown>;

  @Prop({ type: Object })
  after?: Record<string, unknown>;

  @Prop({
    enum: AUDIT_OUTCOMES,
    default: 'success',
    index: true,
  })
  outcome?: string;

  @Prop({ index: true })
  source?: string;

  @Prop({ index: true })
  correlationId?: string;

  @Prop({ type: Object })
  metadata?: Record<string, unknown>;

  @Prop()
  ipAddress?: string;

  @Prop()
  userAgent?: string;

  // Added by Mongoose timestamps option (`createdAt: true`)
  createdAt?: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ business: 1, createdAt: -1 });
AuditLogSchema.index({ resource: 1, resourceId: 1, createdAt: -1 });
AuditLogSchema.index({ action: 1, createdAt: -1 });

const ttlDays = Number(process.env.AUDIT_LOG_TTL_DAYS ?? 0);
if (Number.isFinite(ttlDays) && ttlDays > 0) {
  AuditLogSchema.index(
    { createdAt: 1 },
    { expireAfterSeconds: Math.floor(ttlDays * 24 * 60 * 60) },
  );
}
