import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateSupportTicketStatusDto {
  @ApiProperty({ enum: ['open', 'reviewing', 'resolved', 'closed'] })
  @IsEnum(['open', 'reviewing', 'resolved', 'closed'])
  status: string;
}
