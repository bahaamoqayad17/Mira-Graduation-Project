import {
  IsEmail,
  IsEnum,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProviderFeedbackDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  business?: string;

  @ApiPropertyOptional({
    description: 'Provider user ID when feedback link is provider-specific.',
  })
  @IsOptional()
  @IsMongoId()
  providerUser?: string;

  @ApiPropertyOptional({
    description: 'Provider member ID when feedback link is provider-specific.',
  })
  @IsOptional()
  @IsMongoId()
  providerMember?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  feedbackToken?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  shopName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  instagram?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({
    enum: [
      'mira_followup',
      'qr_code',
      'manual_link',
      'public_link',
      'dashboard',
    ],
  })
  @IsOptional()
  @IsEnum([
    'mira_followup',
    'qr_code',
    'manual_link',
    'public_link',
    'dashboard',
  ])
  source?: string;

  @ApiProperty({
    enum: [
      'definitely_use',
      'like_needs_small_improvements',
      'interested_not_convinced',
      'unsure',
      'would_not_use',
    ],
  })
  @IsEnum([
    'definitely_use',
    'like_needs_small_improvements',
    'interested_not_convinced',
    'unsure',
    'would_not_use',
  ])
  likelihoodOfUse: string;

  @ApiPropertyOptional({ enum: ['yes', 'maybe', 'no'] })
  @IsOptional()
  @IsEnum(['yes', 'maybe', 'no'])
  savesTime?: string;

  @ApiPropertyOptional({ enum: ['yes', 'mostly', 'sometimes_confusing'] })
  @IsOptional()
  @IsEnum(['yes', 'mostly', 'sometimes_confusing'])
  miraClarity?: string;

  @ApiPropertyOptional({ enum: ['yes', 'mostly', 'no'] })
  @IsOptional()
  @IsEnum(['yes', 'mostly', 'no'])
  bookingAccuracy?: string;

  @ApiPropertyOptional({ enum: ['yes', 'maybe', 'no'] })
  @IsOptional()
  @IsEnum(['yes', 'maybe', 'no'])
  wouldPay?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  likedMost?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  confusingOrNeedsImprovement?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  oneThingForYes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  completedBookingFlows?: number;
}
