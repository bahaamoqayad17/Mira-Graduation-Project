import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TimeSlotDto {
  @ApiProperty({ example: '09:00' })
  startTime: string;

  @ApiProperty({ example: '09:45' })
  endTime: string;

  @ApiProperty()
  available: boolean;

  @ApiPropertyOptional()
  providerId?: string;

  @ApiPropertyOptional()
  providerName?: string;

  @ApiPropertyOptional()
  groupedSlotId?: string;

  @ApiPropertyOptional()
  multiProvider?: boolean;
}

export class ServiceSlotDetailDto {
  @ApiProperty()
  serviceId: string;

  @ApiProperty()
  serviceName: string;

  @ApiPropertyOptional()
  price?: number;

  @ApiPropertyOptional()
  providerId?: string;

  @ApiPropertyOptional()
  providerName?: string;

  @ApiProperty()
  startTime: string;

  @ApiProperty()
  endTime: string;

  @ApiProperty()
  durationMins: number;
}

export class TimeSlotWithServicesDto extends TimeSlotDto {
  @ApiPropertyOptional({ type: [ServiceSlotDetailDto] })
  serviceSlots?: ServiceSlotDetailDto[];
}

export class ServiceInfoDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  price?: number;

  @ApiProperty()
  durationMins: number;
}

export class AvailabilityResponseDto {
  @ApiProperty({ example: '2024-01-15' })
  date: string;

  @ApiPropertyOptional({
    description: 'Single service ID (when single service requested)',
  })
  serviceId?: string;

  @ApiPropertyOptional({
    description: 'Array of service IDs (when multiple services requested)',
    type: [String],
  })
  serviceIds?: string[];

  @ApiProperty({ example: 45, description: 'Total duration in minutes' })
  totalDuration: number;

  @ApiPropertyOptional({ type: [ServiceInfoDto] })
  services?: ServiceInfoDto[];

  @ApiPropertyOptional()
  providerId?: string;

  @ApiProperty({ type: [TimeSlotWithServicesDto] })
  slots: TimeSlotWithServicesDto[];

  @ApiProperty()
  businessHours: {
    open: string;
    close: string;
  };
}
