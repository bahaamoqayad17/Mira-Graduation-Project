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

export class CreateCustomerFeedbackDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  business?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  customer?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  conversation?: string;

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

  @ApiProperty({ enum: ['great', 'okay', 'confusing'] })
  @IsEnum(['great', 'okay', 'confusing'])
  bookingExperience: string;

  @ApiPropertyOptional({ enum: ['yes', 'mostly', 'no'] })
  @IsOptional()
  @IsEnum(['yes', 'mostly', 'no'])
  understoodRequest?: string;

  @ApiPropertyOptional({ enum: ['yes', 'maybe', 'no'] })
  @IsOptional()
  @IsEnum(['yes', 'maybe', 'no'])
  wouldUseAgain?: string;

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
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  completedBookingFlows?: number;
}
