import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsIn, IsOptional, IsString } from 'class-validator';
import { AdminPaginationQueryDto } from './admin-pagination-query.dto';

export class AdminListQueryDto extends AdminPaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: ['asc', 'desc'],
    default: 'desc',
  })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortDirection?: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({
    description: 'Inclusive start date/time in ISO-8601 format',
  })
  @Type(() => Date)
  @IsOptional()
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({
    description: 'Exclusive end date/time in ISO-8601 format',
  })
  @Type(() => Date)
  @IsOptional()
  @IsDate()
  to?: Date;
}
