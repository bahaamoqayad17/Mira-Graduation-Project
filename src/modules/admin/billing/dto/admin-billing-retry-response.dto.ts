import { ApiProperty } from '@nestjs/swagger';

export class AdminBillingRetryResponseDto {
  @ApiProperty()
  paymentId: string;

  @ApiProperty()
  attempted: boolean;

  @ApiProperty()
  succeeded: boolean;

  @ApiProperty()
  provider: string;

  @ApiProperty()
  supported: boolean;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  paymentIntentId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  message?: string | null;
}
