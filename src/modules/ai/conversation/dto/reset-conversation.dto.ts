import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ResetConversationDto {
  @ApiProperty({
    description:
      'Customer ID. Finds the conversation for this customer and deletes all messages.',
    example: '507f1f77bcf86cd799439011',
  })
  @IsString()
  customerId: string;
}
