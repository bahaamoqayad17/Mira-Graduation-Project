import { IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PreferredResponseDto {
  @ApiPropertyOptional({
    description: 'The user/customer message that triggered the response',
  })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  userMessage?: string;

  @ApiPropertyOptional({
    description: 'The original AI response that the owner did not like',
  })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  originalResponse?: string;

  @ApiProperty({
    description:
      'The preferred/correct response the owner wants to use instead',
  })
  @IsString()
  @MaxLength(10000)
  preferredResponse: string;
}
