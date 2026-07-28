import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ProviderWaitlistQueryDto {
  @ApiPropertyOptional({ enum: ['waiting', 'notified', 'booked', 'expired'] })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: '2026-07-15' })
  @IsOptional()
  @IsString()
  date?: string;

  @ApiPropertyOptional({
    enum: ['assigned', 'eligible_unassigned', 'all_relevant'],
    default: 'all_relevant',
  })
  @IsOptional()
  @IsIn(['assigned', 'eligible_unassigned', 'all_relevant'])
  scope?: 'assigned' | 'eligible_unassigned' | 'all_relevant' = 'all_relevant';

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 25, default: 25 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 25;
}

