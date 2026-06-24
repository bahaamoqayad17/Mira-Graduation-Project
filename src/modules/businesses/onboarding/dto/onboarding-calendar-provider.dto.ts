import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class OnboardingSquareCalendarDto {
  @ApiPropertyOptional({
    example: 'square_location_id',
    description: 'Square location ID (required if calendar_provider is square)',
  })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiPropertyOptional({
    example: 'square_client_id',
    description: 'Square client ID (required if calendar_provider is square)',
  })
  @IsOptional()
  @IsString()
  client?: string;
}

export class OnboardingCalendarProviderDto {
  @ApiProperty({
    enum: ['native', 'square', 'lucien-platform'],
    example: 'native',
    description: 'Calendar provider to use for the business',
  })
  @IsEnum(['native', 'square', 'lucien-platform'])
  calendar_provider: string;

  @ApiPropertyOptional({
    type: () => OnboardingSquareCalendarDto,
    description: 'Square details (required if calendar_provider is square)',
  })
  @IsOptional()
  square?: OnboardingSquareCalendarDto;
}
