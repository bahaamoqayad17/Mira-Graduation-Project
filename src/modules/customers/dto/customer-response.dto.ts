import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CustomerResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  business: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  mobile_number: string;

  @ApiProperty({ required: false })
  email?: string;

  @ApiProperty()
  vip: boolean;

  @ApiProperty({ type: [String], required: false })
  tags?: string[];

  @ApiProperty({ type: [String], required: false })
  preferences?: string[];

  @ApiProperty({ required: false })
  tone?: string;

  @ApiProperty({ required: false })
  preferredTimeWindow?: string;

  @ApiProperty({ required: false })
  preferredService?: string;

  @ApiProperty({ required: false })
  preferredStaff?: string;

  @ApiProperty({ required: false })
  preferredContactMethod?: string;

  @ApiProperty({ required: false })
  communicationStyle?: string;

  @ApiProperty({ required: false })
  bookingLeadTime?: string;

  @ApiProperty({ required: false })
  budgetPreference?: string;

  @ApiProperty({ type: [String], required: false })
  preferredDays?: string[];

  @ApiProperty({ type: [String], required: false })
  visitGoals?: string[];

  @ApiProperty({ type: [String], required: false })
  avoidNotes?: string[];

  @ApiProperty({ type: [String], required: false })
  memoryNotes?: string[];

  @ApiProperty({ type: [String], required: false })
  inferredNeeds?: string[];

  @ApiProperty({ type: [String], required: false })
  painPoints?: string[];

  @ApiProperty({ type: [String], required: false })
  objections?: string[];

  @ApiProperty({ type: [String], required: false })
  decisionDrivers?: string[];

  @ApiProperty({ required: false })
  engagementLevel?: string;

  @ApiProperty({ required: false })
  stripe?: {
    customerId?: string;
    defaultPaymentMethodId?: string;
    brand?: string;
    last4?: string;
  };

  @ApiPropertyOptional({
    description: 'Total amount spent by customer (from paid bookings)',
  })
  totalAmountSpent?: number;

  @ApiPropertyOptional({
    description: 'Date of last visit (most recent booking)',
  })
  lastVisit?: Date;

  @ApiPropertyOptional({
    description: 'Total number of visits (total bookings)',
  })
  totalVisits?: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
