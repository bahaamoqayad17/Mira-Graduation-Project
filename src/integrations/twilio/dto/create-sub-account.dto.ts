import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSubAccountDto {
  @ApiProperty({
    example: 'My Business Name',
    description: 'Friendly name for the Twilio sub-account',
  })
  @IsString()
  friendlyName: string;
}

export class CreateSubAccountResponseDto {
  @ApiProperty({ example: 'ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' })
  accountSid: string;

  @ApiProperty({ example: 'My Business Name' })
  friendlyName: string;

  @ApiProperty({ example: 'ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' })
  authToken: string;

  @ApiProperty({ example: 'active' })
  status: string;

  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  dateCreated: string;

  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  dateUpdated: string;
}
