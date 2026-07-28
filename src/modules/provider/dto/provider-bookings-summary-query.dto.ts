import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class ProviderBookingsSummaryQueryDto {
  @ApiPropertyOptional({ example: '2026-07-15' })
  @IsOptional()
  @IsString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-07-22' })
  @IsOptional()
  @IsString()
  to?: string;

  @ApiPropertyOptional({ enum: ['day', 'week', 'range'] })
  @IsOptional()
  @IsIn(['day', 'week', 'range'])
  view?: 'day' | 'week' | 'range' = 'range';
}

