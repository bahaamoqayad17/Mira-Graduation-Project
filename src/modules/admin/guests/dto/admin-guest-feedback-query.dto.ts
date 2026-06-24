import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AdminListQueryDto } from '../../common/dto';

export class AdminGuestFeedbackQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({
    enum: ['great', 'okay', 'confusing'],
  })
  @IsOptional()
  @IsIn(['great', 'okay', 'confusing'])
  bookingExperience?: 'great' | 'okay' | 'confusing';

  @ApiPropertyOptional({
    enum: ['createdAt', 'bookingExperience'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'bookingExperience'])
  sortBy?: 'createdAt' | 'bookingExperience' = 'createdAt';
}
