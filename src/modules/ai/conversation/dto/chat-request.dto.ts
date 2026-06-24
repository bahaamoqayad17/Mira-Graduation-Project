import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ChatRequestDto {
  @ApiProperty({
    description: 'User message to send to Mira',
    example: 'I would like to book a haircut for tomorrow',
  })
  @IsString()
  message: string;

  @ApiPropertyOptional({
    description:
      'Customer ID. Provide this or phoneNumber. One conversation per customer (get-or-create).',
    example: '507f1f77bcf86cd799439011',
  })
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiPropertyOptional({
    description:
      'Phone number. Use when customer is unknown (e.g. first SMS). If no customer exists, a guest is created; response includes customerId for next request.',
    example: '+1234567890',
  })
  @IsOptional()
  @IsString()
  phoneNumber?: string;
}
