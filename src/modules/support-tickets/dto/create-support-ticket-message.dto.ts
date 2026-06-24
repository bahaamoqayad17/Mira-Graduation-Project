import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSupportTicketMessageDto {
  @ApiPropertyOptional({
    enum: ['business', 'provider', 'internal'],
  })
  @IsOptional()
  @IsEnum(['business', 'provider', 'internal'])
  senderType?: string;

  @ApiProperty()
  @IsString()
  message: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isInternal?: boolean;
}
