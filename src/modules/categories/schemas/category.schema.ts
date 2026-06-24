import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CategoryDocument = Category & Document;

@Schema({ timestamps: true })
export class Category {
  @Prop({ type: Types.ObjectId, ref: 'Business', required: true })
  business: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true })
  description?: string;

  // Square integration fields
  @Prop()
  squareCategoryId?: string;

  @Prop()
  squareCategoryType?: string;

  @Prop()
  lastSyncedAt?: Date;
}

export const CategorySchema = SchemaFactory.createForClass(Category);

CategorySchema.index({ business: 1, name: 1 }, { unique: true });

CategorySchema.index(
  { business: 1, squareCategoryId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      squareCategoryId: { $exists: true, $ne: null },
    },
  },
);
