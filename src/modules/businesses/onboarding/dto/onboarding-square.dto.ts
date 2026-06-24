import { IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SquareConnectRequestDto {
  @ApiPropertyOptional({
    example: 'https://app.example.com/onboarding?step=4&square=success',
    description:
      'URL to redirect the user after successful Square authorization. If omitted, a default success redirect may be used.',
    maxLength: 2048,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  @IsUrl({ require_tld: false })
  success_url?: string;

  @ApiPropertyOptional({
    example: 'https://app.example.com/onboarding?step=4&square=error',
    description:
      'URL to redirect the user if Square authorization is denied or fails. If omitted, a default error redirect may be used.',
    maxLength: 2048,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  @IsUrl({ require_tld: false })
  error_url?: string;
}

export class SquareConnectResponseDto {
  @ApiProperty({
    example: 'https://connect.squareup.com/oauth2/authorize?client_id=...',
    description:
      'Square authorization URL. Redirect the user here to start OAuth.',
  })
  authorizationUrl: string;

  @ApiPropertyOptional({
    example: 'abc123...',
    description:
      'Opaque state value used for this flow. Returned for debugging only; the backend uses it in the callback.',
  })
  state?: string;
}
