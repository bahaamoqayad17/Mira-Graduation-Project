import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TeamMemberUserDto } from './team-member-response.dto';

export class MostServiceUsedDto {
  @ApiProperty({ description: 'Service ID' })
  serviceId: string;

  @ApiProperty({ description: 'Service name' })
  serviceName: string;

  @ApiProperty({ description: 'Number of bookings for this service' })
  count: number;
}

export class WeeklyDayDetailDto {
  @ApiProperty({
    enum: [
      'sunday',
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
    ],
  })
  day: string;

  @ApiProperty()
  enabled: boolean;

  @ApiProperty({ example: '09:00' })
  startTime: string;

  @ApiProperty({ example: '17:00' })
  endTime: string;

  @ApiPropertyOptional()
  breaks?: Array<{ label?: string; startTime?: string; endTime?: string }>;
}

/** Extends team member response with stats for GET /team-members/:id */
export class TeamMemberDetailResponseDto {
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

  @ApiProperty({ description: 'Total bookings (excluding cancelled/no_show)' })
  totalBookings: number;

  @ApiProperty({ description: 'Total revenue from paid bookings' })
  totalRevenue: number;

  @ApiPropertyOptional({
    type: [WeeklyDayDetailDto],
    description: 'Working schedule (weekly availability)',
  })
  workingSchedule?: WeeklyDayDetailDto[] | null;

  @ApiProperty({
    type: [MostServiceUsedDto],
    description: 'Top services by booking count',
  })
  mostServicesUsed: MostServiceUsedDto[];
}
