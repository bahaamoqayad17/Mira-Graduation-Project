import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class AdminConversationReviewStatusDto {
  @ApiProperty({ enum: ['unreviewed', 'reviewed', 'needs_follow_up'] })
  @IsIn(['unreviewed', 'reviewed', 'needs_follow_up'])
  status: 'unreviewed' | 'reviewed' | 'needs_follow_up';
}
