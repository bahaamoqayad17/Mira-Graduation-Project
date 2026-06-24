import { IsEnum, IsMongoId, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProviderFeedbackTokenDto {
  @ApiPropertyOptional({
    description: 'Optional provider user ID for provider-specific links.',
  })
  @IsOptional()
  @IsMongoId()
  providerUserId?: string;

  @ApiPropertyOptional({
    description: 'Optional provider member ID for provider-specific links.',
  })
  @IsOptional()
  @IsMongoId()
  providerMemberId?: string;

  @ApiPropertyOptional({
    enum: ['qr_code', 'manual_link', 'public_link', 'dashboard'],
    default: 'manual_link',
  })
  @IsOptional()
  @IsEnum(['qr_code', 'manual_link', 'public_link', 'dashboard'])
  source?: string;
}
