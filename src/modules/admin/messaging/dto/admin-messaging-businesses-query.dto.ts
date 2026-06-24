import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AdminMessagingQueryDto } from './admin-messaging-query.dto';

export class AdminMessagingBusinessesQueryDto extends AdminMessagingQueryDto {
  @ApiPropertyOptional({
    enum: [
      'messageCount',
      'outboundMessages',
      'failedOutboundMessages',
      'totalCostUsd',
      'lastMessageAt',
    ],
    default: 'messageCount',
  })
  @IsOptional()
  @IsIn([
    'messageCount',
    'outboundMessages',
    'failedOutboundMessages',
    'totalCostUsd',
    'lastMessageAt',
  ])
  sortBy?:
    | 'messageCount'
    | 'outboundMessages'
    | 'failedOutboundMessages'
    | 'totalCostUsd'
    | 'lastMessageAt' = 'messageCount';
}
