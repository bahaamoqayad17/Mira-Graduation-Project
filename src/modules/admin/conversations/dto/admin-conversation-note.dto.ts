import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class AdminConversationNoteDto {
  @ApiProperty()
  @IsString()
  note: string;
}
