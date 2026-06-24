import { IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateMessageDto {
  @ApiPropertyOptional({ description: 'The user/customer message' })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  userMessage?: string;

  @ApiPropertyOptional({
    description: 'The original AI response (for corrections)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  originalResponse?: string;

  @ApiPropertyOptional({ description: 'The preferred/expected response' })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  preferredResponse?: string;
}
