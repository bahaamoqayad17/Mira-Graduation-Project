import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { AdminListQueryDto } from '../../common/dto';

export class AdminProviderTimeOffQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({ enum: ['pending', 'approved', 'rejected'] })
  @IsOptional()
  @IsIn(['pending', 'approved', 'rejected'])
  status?: 'pending' | 'approved' | 'rejected';

  @ApiPropertyOptional({ enum: ['vacation', 'sick', 'personal', 'other'] })
  @IsOptional()
  @IsIn(['vacation', 'sick', 'personal', 'other'])
  type?: 'vacation' | 'sick' | 'personal' | 'other';
}
