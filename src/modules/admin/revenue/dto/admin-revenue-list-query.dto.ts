import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AdminRevenueQueryDto } from './admin-revenue-query.dto';

export class AdminRevenueListQueryDto extends AdminRevenueQueryDto {
  @ApiPropertyOptional({
    enum: ['createdAt', 'mrr', 'status', 'name'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'mrr', 'status', 'name'])
  sortBy?: 'createdAt' | 'mrr' | 'status' | 'name' = 'createdAt';
}
