import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { AdminListQueryDto } from '../../common/dto';

export class AdminFeedbackQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  businessId?: string;

  @ApiPropertyOptional({
    enum: ['createdAt', 'source'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'source'])
  sortBy?: 'createdAt' | 'source' = 'createdAt';
}
