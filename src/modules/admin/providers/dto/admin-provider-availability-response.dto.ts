import { ApiProperty } from '@nestjs/swagger';

export class AdminProviderAvailabilityBreakDto {
  @ApiProperty({ required: false, nullable: true })
  label?: string | null;

  @ApiProperty({ required: false, nullable: true })
  startTime?: string | null;

  @ApiProperty({ required: false, nullable: true })
  endTime?: string | null;
}

export class AdminProviderAvailabilityDayDto {
  @ApiProperty()
  day: string;

  @ApiProperty()
  enabled: boolean;

  @ApiProperty()
  startTime: string;

  @ApiProperty()
  endTime: string;

  @ApiProperty({ type: [AdminProviderAvailabilityBreakDto] })
  breaks: AdminProviderAvailabilityBreakDto[];

  @ApiProperty()
  availableMinutes: number;
}

export class AdminProviderAvailabilityResponseDto {
  @ApiProperty()
  providerId: string;

  @ApiProperty()
  hasAvailability: boolean;

  @ApiProperty({ type: [AdminProviderAvailabilityDayDto] })
  weekly: AdminProviderAvailabilityDayDto[];

  @ApiProperty()
  weeklyAvailableMinutes: number;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}
