import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class OnboardingPhoneDto {
  @ApiProperty({
    example: '+1234567890',
    description: 'Phone number in E.164 format to purchase',
  })
  @IsString()
  phoneNumber: string;

  @ApiPropertyOptional({
    example: 'US',
    description:
      'Country code for phone number search (if not purchasing specific number)',
  })
  @IsOptional()
  @IsString()
  countryCode?: string;

  @ApiPropertyOptional({
    example: '212',
    description:
      'Area code for phone number search (if not purchasing specific number)',
  })
  @IsOptional()
  @IsString()
  areaCode?: string;

  @ApiPropertyOptional({
    enum: ['sms', 'voice', 'sms,voice'],
    default: 'sms',
    description: 'Capabilities needed for the phone number',
  })
  @IsOptional()
  @IsEnum(['sms', 'voice', 'sms,voice'])
  capabilities?: string;
}
