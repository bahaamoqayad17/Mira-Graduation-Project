import {
  IsString,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsArray,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateKnowledgeBaseItemDto {
  @ApiProperty({ enum: ['faq', 'policy', 'service_info', 'custom'] })
  @IsEnum(['faq', 'policy', 'service_info', 'custom'])
  type: string;

  @ApiProperty({ example: 'How do I book an appointment?' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'You can book an appointment by...' })
  @IsString()
  content: string;

  @ApiProperty({ type: [String], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
