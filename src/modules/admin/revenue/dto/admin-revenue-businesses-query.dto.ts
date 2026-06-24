import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AdminRevenueQueryDto } from './admin-revenue-query.dto';

export class AdminRevenueBusinessesQueryDto extends AdminRevenueQueryDto {
  @ApiPropertyOptional({
    enum: [
      'estimatedTotalRevenueUsd',
      'mrr',
      'estimatedUsageRevenueUsd',
      'confirmedBookings',
      'createdAt',
      'name',
    ],
    default: 'estimatedTotalRevenueUsd',
  })
  @IsOptional()
  @IsIn([
    'estimatedTotalRevenueUsd',
    'mrr',
    'estimatedUsageRevenueUsd',
    'confirmedBookings',
    'createdAt',
    'name',
  ])
  sortBy?:
    | 'estimatedTotalRevenueUsd'
    | 'mrr'
    | 'estimatedUsageRevenueUsd'
    | 'confirmedBookings'
    | 'createdAt'
    | 'name' = 'estimatedTotalRevenueUsd';
}
