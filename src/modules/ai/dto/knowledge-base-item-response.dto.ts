import { ApiProperty } from '@nestjs/swagger';

export class KnowledgeBaseItemResponseDto {
  @ApiProperty()
  _id: string;

  @ApiProperty()
  business: string;

  @ApiProperty()
  type: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  content: string;

  @ApiProperty({ type: [String], required: false })
  tags?: string[];

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
