import { ApiProperty } from '@nestjs/swagger';

export class AdminAuditLogActorDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty()
  actorType: string;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;

  @ApiProperty({ required: false, nullable: true })
  email?: string | null;
}

export class AdminAuditLogBusinessDto {
  @ApiProperty({ required: false, nullable: true })
  id?: string | null;

  @ApiProperty({ required: false, nullable: true })
  name?: string | null;
}

export class AdminAuditLogListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminAuditLogActorDto })
  actor: AdminAuditLogActorDto;

  @ApiProperty({ type: AdminAuditLogBusinessDto })
  business: AdminAuditLogBusinessDto;

  @ApiProperty()
  action: string;

  @ApiProperty()
  resource: string;

  @ApiProperty()
  resourceId: string;

  @ApiProperty({ required: false, nullable: true })
  outcome?: string | null;

  @ApiProperty({ required: false, nullable: true })
  source?: string | null;

  @ApiProperty({ required: false, nullable: true })
  correlationId?: string | null;

  @ApiProperty({ required: false, nullable: true, type: Object })
  metadata?: Record<string, unknown> | null;

  @ApiProperty()
  createdAt: string;
}

export class AdminAuditLogsPaginationDto {
  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  total: number;

  @ApiProperty()
  totalPages: number;

  @ApiProperty()
  hasNextPage: boolean;

  @ApiProperty()
  hasPreviousPage: boolean;
}

export class AdminAuditLogsResponseDto {
  @ApiProperty({ type: [AdminAuditLogListItemDto] })
  data: AdminAuditLogListItemDto[];

  @ApiProperty({ type: AdminAuditLogsPaginationDto })
  pagination: AdminAuditLogsPaginationDto;
}

export class AdminAuditLogDetailResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ type: AdminAuditLogActorDto })
  actor: AdminAuditLogActorDto;

  @ApiProperty({ type: AdminAuditLogBusinessDto })
  business: AdminAuditLogBusinessDto;

  @ApiProperty()
  action: string;

  @ApiProperty()
  resource: string;

  @ApiProperty()
  resourceId: string;

  @ApiProperty({ required: false, nullable: true })
  outcome?: string | null;

  @ApiProperty({ required: false, nullable: true })
  source?: string | null;

  @ApiProperty({ required: false, nullable: true })
  correlationId?: string | null;

  @ApiProperty({ required: false, nullable: true, type: Object })
  before?: Record<string, unknown> | null;

  @ApiProperty({ required: false, nullable: true, type: Object })
  after?: Record<string, unknown> | null;

  @ApiProperty({ required: false, nullable: true, type: Object })
  metadata?: Record<string, unknown> | null;

  @ApiProperty({ required: false, nullable: true })
  ipAddress?: string | null;

  @ApiProperty({ required: false, nullable: true })
  userAgent?: string | null;

  @ApiProperty()
  createdAt: string;
}
