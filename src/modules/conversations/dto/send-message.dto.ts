import {
  IsString,
  IsEnum,
  IsOptional,
  IsObject,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SendMessageDto {
  @ApiProperty({ description: 'Message content' })
  @IsString()
  @MaxLength(10000)
  content: string;

  @ApiPropertyOptional({ enum: ['inbound', 'outbound'], default: 'outbound' })
  @IsOptional()
  @IsEnum(['inbound', 'outbound'])
  direction?: 'inbound' | 'outbound';

  @ApiPropertyOptional({
    description:
      'Sender: kind (customer, user, ai, system), ref (ObjectId), label',
  })
  @IsOptional()
  @IsObject()
  sender?: {
    kind?: string;
    ref?: string;
    label?: string;
  };
}
