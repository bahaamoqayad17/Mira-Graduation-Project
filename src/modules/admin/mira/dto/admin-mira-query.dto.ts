import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { AdminDateRangeQueryDto } from '../../common/dto';

export class AdminMiraQueryDto extends AdminDateRangeQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  businessId?: string;
}
