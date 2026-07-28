import {
  IsString,
  IsEmail,
  IsEnum,
  IsOptional,
  IsArray,
  IsBoolean,
  IsMongoId,
  IsNumber,
  MinLength,
  Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { normalizeTeamMemberRoleInput } from '../../../auth/utils/member-access.util';

export class UpdateTeamMemberDto {
  @ApiPropertyOptional({ example: 'Jane Doe' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @ApiPropertyOptional({ example: 'jane@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+1234567890' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  mobile_number?: string;

  @ApiPropertyOptional({ enum: ['owner', 'provider'] })
  @IsOptional()
  @Transform(({ value }) => normalizeTeamMemberRoleInput(value))
  @IsEnum(['owner', 'provider'])
  role?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];

  @ApiPropertyOptional({ enum: ['active', 'invited', 'removed'] })
  @IsOptional()
  @IsEnum(['active', 'invited', 'removed'])
  status?: string;

  @ApiPropertyOptional({
    description: 'Whether this team member can be selected for bookings.',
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
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  bookingPriority?: number;
}
