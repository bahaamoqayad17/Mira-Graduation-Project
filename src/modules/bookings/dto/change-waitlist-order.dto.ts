import { IsInt, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class ChangeWaitlistOrderDto {
  @ApiProperty({
    description: 'New position (0-based or 1-based; order is sorted ascending)',
    example: 0,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  order: number;
}
