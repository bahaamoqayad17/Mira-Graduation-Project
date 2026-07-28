import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString } from 'class-validator';
import { AdminListQueryDto } from '../../common/dto';

function parseBoolean(value: unknown): boolean | unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const normalized = value.trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) {
    return true;
  }
  if (['false', '0', 'no', 'off'].includes(normalized)) {
    return false;
  }

  return value;
}

export class AdminProvidersQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  businessId?: string;

  @ApiPropertyOptional({ enum: ['admin', 'owner', 'manager', 'staff', 'provider'] })
  @IsOptional()
  @IsIn(['admin', 'owner', 'manager', 'staff', 'provider'])
  role?: 'admin' | 'owner' | 'manager' | 'staff' | 'provider';

  @ApiPropertyOptional({ enum: ['active', 'invited', 'removed'] })
  @IsOptional()
  @IsIn(['active', 'invited', 'removed'])
  status?: 'active' | 'invited' | 'removed';

  @ApiPropertyOptional()
  @Transform(({ value }) => parseBoolean(value))
  @IsOptional()
  @IsBoolean()
  isBookableProvider?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  serviceId?: string;

  @ApiPropertyOptional({
    enum: ['createdAt', 'bookingPriority', 'totalBookings', 'completedBookings'],
    default: 'createdAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'bookingPriority', 'totalBookings', 'completedBookings'])
  sortBy?:
    | 'createdAt'
    | 'bookingPriority'
    | 'totalBookings'
    | 'completedBookings' = 'createdAt';
}
