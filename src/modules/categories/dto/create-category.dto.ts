import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Hair' })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'Hair related services',
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;
}
