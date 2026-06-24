import { PartialType } from '@nestjs/swagger';
import { CreateBusinessDto } from './create-business.dto';
import { Type } from 'class-transformer';
import {
  IsOptional,
  IsEnum,
  IsString,
  IsObject,
  ValidateNested,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class SquareBusinessUpdateDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  client?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  access_token?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  refresh_token?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  expires_at?: Date;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  merchant_id?: string;

  @ApiProperty({ enum: ['sandbox', 'production'], required: false })
  @IsOptional()
  @IsString()
  environment?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  location_id?: string;
}

export class UpdateBusinessDto extends PartialType(CreateBusinessDto) {
  @ApiProperty({
    enum: ['setup', 'active', 'paused', 'suspended', 'churned'],
    required: false,
  })
  @IsOptional()
  @IsEnum(['setup', 'active', 'paused', 'suspended', 'churned'])
  status?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  stripeConnectAccountId?: string;

  @ApiProperty({
    enum: ['native', 'square', 'lucien-platform'],
    required: false,
  })
  @IsOptional()
  @IsEnum(['native', 'square', 'lucien-platform'])
  calendar_provider?: string;

  @ApiProperty({ required: false, type: () => SquareBusinessUpdateDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => SquareBusinessUpdateDto)
  square?: SquareBusinessUpdateDto;
}
