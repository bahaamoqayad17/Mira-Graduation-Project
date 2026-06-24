import { ApiProperty } from '@nestjs/swagger';

class BreakDto {
  @ApiProperty({ required: false })
  label?: string;

  @ApiProperty()
  start: string;

  @ApiProperty()
  end: string;
}

class WeeklyDayDto {
  @ApiProperty()
  day: number;

  @ApiProperty()
  enabled: boolean;

  @ApiProperty()
  open: string;

  @ApiProperty()
  close: string;

  @ApiProperty({ type: [BreakDto], required: false })
  breaks?: BreakDto[];
}

export class BusinessHoursResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  business: string;

  @ApiProperty({ type: [WeeklyDayDto] })
  weekly: WeeklyDayDto[];

  @ApiProperty()
  updatedAt: Date;
}
