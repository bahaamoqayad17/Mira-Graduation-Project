import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AdminFeedbackQueryDto } from './admin-feedback-query.dto';

export class AdminFeedbackProviderQueryDto extends AdminFeedbackQueryDto {
  @ApiPropertyOptional({
    enum: [
      'definitely_use',
      'like_needs_small_improvements',
      'interested_not_convinced',
      'unsure',
      'would_not_use',
    ],
  })
  @IsOptional()
  @IsIn([
    'definitely_use',
    'like_needs_small_improvements',
    'interested_not_convinced',
    'unsure',
    'would_not_use',
  ])
  likelihoodOfUse?:
    | 'definitely_use'
    | 'like_needs_small_improvements'
    | 'interested_not_convinced'
    | 'unsure'
    | 'would_not_use';
}
