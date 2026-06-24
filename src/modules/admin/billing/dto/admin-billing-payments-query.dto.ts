import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { AdminBillingQueryDto } from './admin-billing-query.dto';

export class AdminBillingPaymentsQueryDto extends AdminBillingQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bookingId?: string;

  @ApiPropertyOptional({
    enum: ['pending', 'succeeded', 'failed', 'refunded'],
  })
  @IsOptional()
  @IsIn(['pending', 'succeeded', 'failed', 'refunded'])
  status?: 'pending' | 'succeeded' | 'failed' | 'refunded';

  @ApiPropertyOptional({
    enum: ['createdAt', 'amount', 'status'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'amount', 'status'])
  sortBy?: 'createdAt' | 'amount' | 'status' = 'createdAt';
}
