import { ApiProperty } from '@nestjs/swagger';

export class AdminRevenueMrrTrendPointDto {
  @ApiProperty()
  month: string;

  @ApiProperty()
  mrr: number;

  @ApiProperty()
  arr: number;

  @ApiProperty()
  activeSubscriptions: number;

  @ApiProperty()
  newMrrUsd: number;

  @ApiProperty()
  expansionMrrUsd: number;

  @ApiProperty()
  churnedMrrUsd: number;

  @ApiProperty()
  netNewMrrUsd: number;
}

export class AdminRevenueMrrResponseDto {
  @ApiProperty()
  currentMrr: number;

  @ApiProperty()
  currentArr: number;

  @ApiProperty()
  activeSubscriptions: number;

  @ApiProperty({ type: [AdminRevenueMrrTrendPointDto] })
  trends: AdminRevenueMrrTrendPointDto[];

  @ApiProperty()
  generatedAt: string;

  @ApiProperty()
  periodStart: string;

  @ApiProperty()
  periodEnd: string;
}
