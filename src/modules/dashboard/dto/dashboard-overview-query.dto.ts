import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class DashboardOverviewQueryDto {
  @ApiPropertyOptional({
    description: 'IANA timezone name used for date bucketing',
    example: 'America/New_York',
  })
  @IsOptional()
  @IsString()
  timezone?: string;

  @ApiPropertyOptional({
    description: 'Maximum number of recent activity events to return',
    example: 10,
    default: 10,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: 'Upcoming bookings limit',
    example: 6,
    default: 6,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  upcomingLimit?: number = 6;
}
