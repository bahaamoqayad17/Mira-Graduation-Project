import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AdminFeedbackQueryDto } from './admin-feedback-query.dto';

export class AdminFeedbackCustomerQueryDto extends AdminFeedbackQueryDto {
  @ApiPropertyOptional({
    enum: ['great', 'okay', 'confusing'],
  })
  @IsOptional()
  @IsIn(['great', 'okay', 'confusing'])
  bookingExperience?: 'great' | 'okay' | 'confusing';
}
