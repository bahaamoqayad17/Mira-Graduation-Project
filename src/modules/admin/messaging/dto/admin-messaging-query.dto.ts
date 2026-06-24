import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { AdminListQueryDto } from '../../common/dto';

export class AdminMessagingQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  businessId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  conversationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerId?: string;

  @ApiPropertyOptional({
    enum: ['twilio', 'sent_dm', 'manual', 'system', 'unknown'],
  })
  @IsOptional()
  @IsIn(['twilio', 'sent_dm', 'manual', 'system', 'unknown'])
  provider?: 'twilio' | 'sent_dm' | 'manual' | 'system' | 'unknown';

  @ApiPropertyOptional({
    enum: ['sms', 'whatsapp', 'rcs', 'web', 'unknown'],
  })
  @IsOptional()
  @IsIn(['sms', 'whatsapp', 'rcs', 'web', 'unknown'])
  channel?: 'sms' | 'whatsapp' | 'rcs' | 'web' | 'unknown';

  @ApiPropertyOptional({
    enum: ['inbound', 'outbound'],
  })
  @IsOptional()
  @IsIn(['inbound', 'outbound'])
  direction?: 'inbound' | 'outbound';

  @ApiPropertyOptional({
    description:
      'Normalized or provider-native status, for example delivered, failed, queued, sent, undelivered, accepted.',
  })
  @IsOptional()
  @IsString()
  status?: string;
}
