import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional } from 'class-validator';

export class ProviderOverviewQueryDto {
  @ApiPropertyOptional({
    example: '2026-07-15',
    description: 'Business-local date in YYYY-MM-DD format',
  })
  @IsOptional()
  @IsDateString()
  date?: string;
}

