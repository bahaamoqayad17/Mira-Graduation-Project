import {
  IsString,
  IsEmail,
  IsEnum,
  IsOptional,
  MinLength,
  IsArray,
  IsBoolean,
  IsMongoId,
  IsNumber,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTeamMemberDto {
  @ApiProperty({ example: 'Jane Doe' })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({ example: 'jane@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '+1234567890' })
  @IsString()
  @MinLength(1)
  mobile_number: string;

  @ApiProperty({
    example: 'staff',
    enum: ['admin', 'owner', 'manager', 'staff'],
  })
  @IsEnum(['admin', 'owner', 'manager', 'staff'])
  role: string;

  @ApiProperty({ type: [String], required: false })
  @IsOptional()
  @IsString({ each: true })
  permissions?: string[];

  @ApiPropertyOptional({
    description: 'Whether this team member can be selected for bookings.',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isBookableProvider?: boolean;

  @ApiPropertyOptional({
    description: 'Public/provider display name shown in booking flows.',
  })
  @IsOptional()
  @IsString()
  providerDisplayName?: string;

  @ApiPropertyOptional({
    description:
      'Services this provider can perform. Empty means no explicit restriction.',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  serviceIds?: string[];

  @ApiPropertyOptional({
    description: 'Lower priority providers are suggested first.',
    default: 100,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  bookingPriority?: number;
}
