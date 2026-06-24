import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class AdminBusinessMiraStatusUpdateDto {
  @ApiProperty({
    enum: ['pending_setup', 'active', 'paused', 'inactive', 'degraded'],
  })
  @IsIn(['pending_setup', 'active', 'paused', 'inactive', 'degraded'])
  miraStatus: 'pending_setup' | 'active' | 'paused' | 'inactive' | 'degraded';
}
