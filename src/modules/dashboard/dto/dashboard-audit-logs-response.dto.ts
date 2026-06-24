import { ApiProperty } from '@nestjs/swagger';

export class DashboardAuditLogItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  occurredAt: string;

  @ApiProperty({ required: false })
  userId?: string;

  @ApiProperty()
  actorType: string;

  @ApiProperty()
  action: string;

  @ApiProperty()
  resource: string;

  @ApiProperty()
  resourceId: string;

  @ApiProperty()
  outcome: string;

  @ApiProperty({ required: false })
  source?: string;

  @ApiProperty({ required: false })
  correlationId?: string;

  @ApiProperty({ required: false, type: Object })
  metadata?: Record<string, unknown>;
}

export class DashboardAuditLogsResponseDto {
  @ApiProperty({ type: [DashboardAuditLogItemDto] })
  items: DashboardAuditLogItemDto[];

  @ApiProperty()
  hasMore: boolean;

  @ApiProperty({ required: false })
  nextCursor?: string;
}
