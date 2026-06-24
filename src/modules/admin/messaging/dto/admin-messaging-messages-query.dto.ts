import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AdminMessagingQueryDto } from './admin-messaging-query.dto';

export class AdminMessagingMessagesQueryDto extends AdminMessagingQueryDto {
  @ApiPropertyOptional({
    enum: ['createdAt', 'status', 'cost'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'status', 'cost'])
  sortBy?: 'createdAt' | 'status' | 'cost' = 'createdAt';
}
