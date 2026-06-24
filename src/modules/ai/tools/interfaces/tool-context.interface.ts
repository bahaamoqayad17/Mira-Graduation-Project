import { Types } from 'mongoose';
export interface ToolContext {
  businessId: Types.ObjectId;
  customerId?: Types.ObjectId;
  conversationId?: Types.ObjectId;
  userId?: Types.ObjectId;
}
