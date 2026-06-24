import { ApiProperty } from '@nestjs/swagger';

export class AdminMiraToolUsageItemDto {
  @ApiProperty({ required: false, nullable: true })
  name?: string | null;

  @ApiProperty()
  usageCount: number;

  @ApiProperty()
  successCount: number;

  @ApiProperty()
  failureCount: number;

  @ApiProperty()
  uniqueConversations: number;
}

export class AdminMiraToolUsageResponseDto {
  @ApiProperty({ type: [AdminMiraToolUsageItemDto] })
  data: AdminMiraToolUsageItemDto[];
}
