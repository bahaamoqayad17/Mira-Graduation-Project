import { ApiProperty } from '@nestjs/swagger';

export class ProviderDto {
  @ApiProperty()
  _id: string;

  @ApiProperty({ required: false })
  memberId?: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  available: boolean;

  @ApiProperty()
  availableSlots: number;

  @ApiProperty({ type: [String], required: false })
  serviceIds?: string[];
}

export class ProvidersResponseDto {
  @ApiProperty({ type: [ProviderDto] })
  providers: ProviderDto[];

  @ApiProperty()
  anyAvailable: boolean;
}
