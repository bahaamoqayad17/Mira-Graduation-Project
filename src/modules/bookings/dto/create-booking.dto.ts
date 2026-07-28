import {
  IsString,
  IsDate,
  IsOptional,
  IsEnum,
  IsArray,
  ArrayMinSize,
  ArrayMaxSize,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBookingSegmentDto {
  @ApiProperty()
  @IsString()
  service: string;

  @ApiProperty()
  @IsString()
  provider: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  @IsDate()
  @Type(() => Date)
  startAt: Date;

  @ApiPropertyOptional({ example: '2024-01-15T10:45:00Z' })
  @IsOptional()
  @IsDate()
  @Type(() => Date)
  endAt?: Date;
}

export class CreateBookingDto {
  @ApiProperty()
  @IsString()
  customer: string;

  @ApiProperty({
    description:
      'Provider member ID. Use "any" for auto-assignment to any available provider',
  })
  @ValidateIf((o) => !o.segments || o.segments.length === 0)
  @IsString()
  provider: string;

  @ApiPropertyOptional({
    description:
      'Single service ID. Use this OR services array (not both). Duration and amount will be auto-calculated.',
  })
  @ValidateIf(
    (o) =>
      (!o.services || o.services.length === 0) &&
      (!o.segments || o.segments.length === 0),
  )
  @IsString()
  service?: string;

  @ApiPropertyOptional({
    description:
      'Array of service IDs in order (max 2). Use this OR single service (not both). Services will be booked consecutively. Duration and amount will be auto-calculated.',
    type: [String],
    maxItems: 2,
  })
  @ValidateIf((o) => !o.service && (!o.segments || o.segments.length === 0))
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(2)
  @IsString({ each: true })
  services?: string[];

  @ApiPropertyOptional({
    description:
      'Exact service/provider segments for grouped multi-provider bookings.',
    type: [CreateBookingSegmentDto],
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @Type(() => CreateBookingSegmentDto)
  segments?: CreateBookingSegmentDto[];

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  @ValidateIf((o) => !o.segments || o.segments.length === 0)
  @IsDate()
  @Type(() => Date)
  startAt: Date;

  @ApiProperty({
    enum: [
      'pending',
      'confirmed',
      'in_progress',
      'completed',
      'cancelled',
      'no_show',
    ],
    required: false,
  })
  @IsOptional()
  @IsEnum([
    'pending',
    'confirmed',
    'in_progress',
    'completed',
    'cancelled',
    'no_show',
  ])
  status?: string;

  @ApiProperty({ enum: ['sms', 'dashboard', 'walk_in', 'ai'], required: false })
  @IsOptional()
  @IsEnum(['sms', 'dashboard', 'walk_in', 'ai'])
  source?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ example: 'USD', required: false })
  @IsOptional()
  @IsString()
  currency?: string;
}
