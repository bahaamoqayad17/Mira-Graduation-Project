import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsOptional } from 'class-validator';

export class AdminDateRangeQueryDto {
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
