import {
  IsArray,
  IsNumber,
  IsBoolean,
  IsString,
  IsOptional,
  ValidateNested,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class BreakDto {
  @ApiProperty({ example: 'Lunch', required: false })
  @IsOptional()
  @IsString()
  label?: string;

  @ApiProperty({ example: '12:00' })
  @IsString()
  start: string;

  @ApiProperty({ example: '13:00' })
  @IsString()
  end: string;
}

class WeeklyDayDto {
  @ApiProperty({ example: 1, description: '0 = Sunday, 6 = Saturday' })
  @IsNumber()
  @Min(0)
  @Max(6)
  day: number;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiProperty({ example: '09:00' })
  @IsString()
  open: string;

  @ApiProperty({ example: '17:00' })
  @IsString()
  close: string;

  @ApiProperty({ type: [BreakDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BreakDto)
  breaks?: BreakDto[];
}

export class UpdateBusinessHoursDto {
  @ApiProperty({ type: [WeeklyDayDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WeeklyDayDto)
  weekly: WeeklyDayDto[];
}
