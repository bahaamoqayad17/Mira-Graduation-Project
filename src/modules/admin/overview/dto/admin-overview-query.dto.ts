import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsInt, IsOptional, Max, Min } from 'class-validator';

export class AdminOverviewQueryDto {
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

  @ApiPropertyOptional({
    description: 'Maximum number of recent businesses to return',
    default: 5,
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  recentBusinessesLimit?: number = 5;

  @ApiPropertyOptional({
    description: 'Maximum number of critical tickets to return',
    default: 5,
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  criticalTicketsLimit?: number = 5;

  @ApiPropertyOptional({
    description: 'Maximum number of failed payments to return',
    default: 5,
  })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  failedPaymentsLimit?: number = 5;
}
