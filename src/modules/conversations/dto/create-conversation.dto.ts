import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateConversationDto {
  @ApiProperty()
  @IsString()
  customer: string;

  @ApiProperty({ enum: ['sms', 'dashboard', 'whatsapp'], required: false })
  @IsOptional()
  @IsEnum(['sms', 'dashboard', 'whatsapp'])
  channel?: string;
}
