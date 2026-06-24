import { IsString, IsOptional, IsDateString, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateWaitlistDto {
  @ApiProperty({ description: 'Customer document _id' })
  @IsString()
  customer: string;

  @ApiProperty({ description: 'Service document _id' })
  @IsString()
  service: string;

  @ApiPropertyOptional({ description: 'Provider/Staff User _id' })
  @IsOptional()
  @IsString()
  provider?: string;

  @ApiPropertyOptional({ description: 'Preferred date (ISO or YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  preferredDate?: string;

  @ApiPropertyOptional({ type: [String], example: ['morning', '09:00-12:00'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredTimeRanges?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}
