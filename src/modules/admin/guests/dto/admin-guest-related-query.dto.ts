import { ApiPropertyOptional } from '@nestjs/swagger';
import { AdminListQueryDto } from '../../common/dto';

export class AdminGuestRelatedQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({
    enum: ['createdAt', 'updatedAt'],
    default: 'createdAt',
  })
  sortBy?: 'createdAt' | 'updatedAt' = 'createdAt';
}
