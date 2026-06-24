import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AdminListQueryDto } from '../../common/dto';

export class AdminGuestConversationsQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({ enum: ['sms', 'dashboard'] })
  @IsOptional()
  @IsIn(['sms', 'dashboard'])
  channel?: 'sms' | 'dashboard';

  @ApiPropertyOptional({ enum: ['active', 'resolved', 'archived'] })
  @IsOptional()
  @IsIn(['active', 'resolved', 'archived'])
  status?: 'active' | 'resolved' | 'archived';

  @ApiPropertyOptional({
    enum: ['createdAt', 'lastMessageAt', 'aiCostUsd', 'messageCount'],
    default: 'lastMessageAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'lastMessageAt', 'aiCostUsd', 'messageCount'])
  sortBy?: 'createdAt' | 'lastMessageAt' | 'aiCostUsd' | 'messageCount' =
    'lastMessageAt';
}
