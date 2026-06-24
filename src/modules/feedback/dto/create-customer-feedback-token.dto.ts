import { IsEnum, IsMongoId, IsNumber, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCustomerFeedbackTokenDto {
  @ApiPropertyOptional({
    description: 'Optional customer ID for customer-specific feedback links.',
  })
  @IsOptional()
  @IsMongoId()
  customerId?: string;

  @ApiPropertyOptional({
    enum: [
      'mira_followup',
      'qr_code',
      'manual_link',
      'public_link',
      'dashboard',
    ],
    default: 'manual_link',
  })
  @IsOptional()
  @IsEnum([
    'mira_followup',
    'qr_code',
    'manual_link',
    'public_link',
    'dashboard',
  ])
  source?: string;

  @ApiPropertyOptional({
    description: 'Optional completed booking flow count for Mira-style links.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  completedBookingFlows?: number;
}
