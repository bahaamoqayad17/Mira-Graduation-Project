import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { AdminListQueryDto } from '../../common/dto';

export class AdminBookingsQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  businessId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  providerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  serviceId?: string;

  @ApiPropertyOptional({
    enum: [
      'pending',
      'confirmed',
      'in_progress',
      'completed',
      'cancelled',
      'no_show',
    ],
  })
  @IsOptional()
  @IsIn([
    'pending',
    'confirmed',
    'in_progress',
    'completed',
    'cancelled',
    'no_show',
  ])
  status?:
    | 'pending'
    | 'confirmed'
    | 'in_progress'
    | 'completed'
    | 'cancelled'
    | 'no_show';

  @ApiPropertyOptional({ enum: ['sms', 'dashboard', 'walk_in', 'ai'] })
  @IsOptional()
  @IsIn(['sms', 'dashboard', 'walk_in', 'ai'])
  source?: 'sms' | 'dashboard' | 'walk_in' | 'ai';

  @ApiPropertyOptional({
    enum: ['unpaid', 'requires_payment', 'paid', 'refunded'],
  })
  @IsOptional()
  @IsIn(['unpaid', 'requires_payment', 'paid', 'refunded'])
  paymentStatus?: 'unpaid' | 'requires_payment' | 'paid' | 'refunded';

  @ApiPropertyOptional({
    enum: ['createdAt', 'startAt', 'amount', 'status'],
    default: 'startAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'startAt', 'amount', 'status'])
  sortBy?: 'createdAt' | 'startAt' | 'amount' | 'status' = 'startAt';
}
