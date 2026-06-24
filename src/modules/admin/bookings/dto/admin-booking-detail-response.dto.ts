import { ApiProperty } from '@nestjs/swagger';
import {
  AdminBookingBusinessDto,
  AdminBookingCustomerDto,
  AdminBookingProviderDto,
  AdminBookingServiceDto,
} from './admin-bookings-response.dto';

export class AdminBookingPaymentDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  status?: string | null;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty({ required: false, nullable: true })
  receiptUrl?: string | null;

  @ApiProperty({ required: false, nullable: true })
  refundReason?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;
}

export class AdminBookingRelatedConversationDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  channel: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  lastMessageAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastMessagePreview?: string | null;

  @ApiProperty()
  messageCount: number;

  @ApiProperty()
  aiCostUsd: number;

  @ApiProperty()
  matchReason: string;
}

export class AdminBookingSyncDto {
  @ApiProperty({ required: false, nullable: true })
  squareBookingId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  squareSlotId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  syncStatus?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastSyncedAt?: string | null;
}

export class AdminBookingDetailResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminBookingBusinessDto })
  business: AdminBookingBusinessDto;

  @ApiProperty({ type: AdminBookingCustomerDto })
  customer: AdminBookingCustomerDto;

  @ApiProperty({ type: AdminBookingProviderDto })
  provider: AdminBookingProviderDto;

  @ApiProperty({ type: AdminBookingServiceDto })
  service: AdminBookingServiceDto;

  @ApiProperty()
  status: string;

  @ApiProperty()
  source: string;

  @ApiProperty()
  paymentStatus: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  durationMins: number;

  @ApiProperty()
  startAt: string;

  @ApiProperty()
  endAt: string;

  @ApiProperty({ required: false, nullable: true })
  notes?: string | null;

  @ApiProperty({ type: AdminBookingPaymentDto, required: false, nullable: true })
  payment?: AdminBookingPaymentDto | null;

  @ApiProperty({
    type: AdminBookingRelatedConversationDto,
    required: false,
    nullable: true,
  })
  relatedConversation?: AdminBookingRelatedConversationDto | null;

  @ApiProperty({ type: AdminBookingSyncDto })
  sync: AdminBookingSyncDto;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}
