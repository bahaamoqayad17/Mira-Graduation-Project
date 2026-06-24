import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

class AdminMaintenanceBannerDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  message?: string;
}

export class UpdateAdminSettingsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  defaultLocale?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  defaultCurrency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  supportEmail?: string;

  @ApiPropertyOptional({ type: AdminMaintenanceBannerDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => AdminMaintenanceBannerDto)
  maintenanceBanner?: AdminMaintenanceBannerDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  defaultAiModel?: string;

  @ApiPropertyOptional({
    enum: ['pending_setup', 'active', 'paused', 'inactive', 'degraded'],
  })
  @IsOptional()
  @IsIn(['pending_setup', 'active', 'paused', 'inactive', 'degraded'])
  defaultMiraStatusForNewBusinesses?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 365 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(365)
  trialLengthDays?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  signupEnabled?: boolean;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsEmail({}, { each: true })
  adminNotificationEmails?: string[];
}
