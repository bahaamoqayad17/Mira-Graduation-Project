import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TeamMemberUserDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  mobile_number: string;

  @ApiPropertyOptional()
  role?: string;

  @ApiPropertyOptional()
  status?: string;
}

export class TeamMemberResponseDto {
  @ApiProperty({ description: 'Member document ID' })
  _id: string;

  @ApiProperty({ type: TeamMemberUserDto, description: 'User (populated)' })
  user: TeamMemberUserDto;

  @ApiProperty({ enum: ['admin', 'owner', 'manager', 'staff'] })
  role: string;

  @ApiPropertyOptional({ type: [String] })
  permissions?: string[];

  @ApiProperty({ enum: ['active', 'invited', 'removed'] })
  status: string;

  @ApiPropertyOptional()
  isBookableProvider?: boolean;

  @ApiPropertyOptional()
  providerDisplayName?: string;

  @ApiPropertyOptional({ type: [String] })
  serviceIds?: string[];

  @ApiPropertyOptional()
  bookingPriority?: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
