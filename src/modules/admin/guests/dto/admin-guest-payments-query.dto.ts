import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AdminListQueryDto } from '../../common/dto';

export class AdminGuestPaymentsQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({ enum: ['pending', 'succeeded', 'failed', 'refunded'] })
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
