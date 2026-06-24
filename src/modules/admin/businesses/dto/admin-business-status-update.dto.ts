import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export class AdminBusinessStatusUpdateDto {
  @ApiProperty({
    enum: ['setup', 'active', 'paused', 'suspended', 'churned'],
  })
  @IsIn(['setup', 'active', 'paused', 'suspended', 'churned'])
  status: 'setup' | 'active' | 'paused' | 'suspended' | 'churned';
}
