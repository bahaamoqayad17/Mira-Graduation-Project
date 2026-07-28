import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type MemberDocument = Member & Document;

@Schema({ timestamps: true })
export class Member {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Business', required: true })
  business: Types.ObjectId;

  @Prop({
    enum: ['admin', 'owner', 'manager', 'staff', 'provider'],
    required: true,
  })
  role: string;

  @Prop({ type: [String] })
  permissions?: string[];

  @Prop({
    enum: ['active', 'invited', 'removed'],
    default: 'active',
  })
  status: string;

  @Prop({ default: true })
  isBookableProvider?: boolean;

  @Prop()
  providerDisplayName?: string;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'Service' }], default: [] })
  serviceIds?: Types.ObjectId[];

  @Prop({ default: 100 })
  bookingPriority?: number;

  // Square integration field
  @Prop()
  squareTeamMemberId?: string;
}

export const MemberSchema = SchemaFactory.createForClass(Member);

// Compound unique index
MemberSchema.index({ user: 1, business: 1 }, { unique: true });

// Index for Square team member mapping
MemberSchema.index({ business: 1, squareTeamMemberId: 1 }, { sparse: true });

// Indexes for bookable provider lookup
MemberSchema.index({ business: 1, status: 1, isBookableProvider: 1 });
MemberSchema.index({ business: 1, serviceIds: 1 });
