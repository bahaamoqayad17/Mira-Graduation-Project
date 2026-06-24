import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ServiceDocument = Service & Document;

@Schema({ timestamps: true })
export class Service {
  @Prop({ type: Types.ObjectId, ref: 'Business', required: true })
  business: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Category' })
  category?: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop()
  description?: string;

  @Prop({ required: true })
  durationMins: number;

  @Prop({ required: true })
  price: number;

  @Prop({ default: 'USD' })
  currency: string;

  @Prop({ default: 0 })
  bufferBeforeMins: number;

  @Prop({ default: 0 })
  bufferAfterMins: number;

  // Square integration fields
  @Prop()
  squareServiceId?: string;

  @Prop()
  squareCatalogItemId?: string;

  @Prop()
  squareVariationName?: string;

  @Prop()
  squareServiceVersion?: number;

  @Prop()
  lastSyncedAt?: Date;

  @Prop({ default: true })
  isActive: boolean;
}

export const ServiceSchema = SchemaFactory.createForClass(Service);

// Unique index for Square service mapping
ServiceSchema.index(
  { business: 1, squareServiceId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      squareServiceId: { $exists: true, $ne: null },
    },
  },
);

ServiceSchema.index({ business: 1, category: 1 });
