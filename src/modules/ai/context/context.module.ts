import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ContextService } from './context.service';
import { BusinessContextBuilder } from './builders/business-context.builder';
import { KnowledgeBaseBuilder } from './builders/knowledge-base.builder';
import { CustomerContextBuilder } from './builders/customer-context.builder';
import { ContextCacheService } from './cache/context-cache.service';
import {
  Business,
  BusinessSchema,
} from '../../businesses/schemas/business.schema';
import {
  AISettings,
  AISettingsSchema,
} from '../../businesses/schemas/ai-settings.schema';
import {
  BusinessHours,
  BusinessHoursSchema,
} from '../../businesses/schemas/business-hours.schema';
import {
  KnowledgeBaseItem,
  KnowledgeBaseItemSchema,
} from '../schemas/knowledge-base-item.schema';
import { Service, ServiceSchema } from '../../services/schemas/service.schema';
import {
  Category,
  CategorySchema,
} from '../../categories/schemas/category.schema';
import {
  Customer,
  CustomerSchema,
} from '../../customers/schemas/customer.schema';
import { Booking, BookingSchema } from '../../bookings/schemas/booking.schema';
import { Member, MemberSchema } from '../../users/schemas/member.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Business.name, schema: BusinessSchema },
      { name: AISettings.name, schema: AISettingsSchema },
      { name: BusinessHours.name, schema: BusinessHoursSchema },
      { name: KnowledgeBaseItem.name, schema: KnowledgeBaseItemSchema },
      { name: Service.name, schema: ServiceSchema },
      { name: Category.name, schema: CategorySchema },
      { name: Customer.name, schema: CustomerSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Member.name, schema: MemberSchema },
    ]),
  ],
  providers: [
    ContextService,
    BusinessContextBuilder,
    KnowledgeBaseBuilder,
    CustomerContextBuilder,
    ContextCacheService,
  ],
  exports: [ContextService],
})
export class ContextModule {}
