import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDate,
  IsIn,
  IsOptional,
  IsString,
} from 'class-validator';
import { AdminListQueryDto } from '../../common/dto/admin-list-query.dto';

export class AdminMiraCentralSendMessageDto {
  @ApiProperty()
  @IsString()
  message: string;
}

export class AdminMiraCentralUpdateStatusDto {
  @ApiProperty({ enum: ['active', 'resolved', 'archived'] })
  @IsIn(['active', 'resolved', 'archived'])
  status: 'active' | 'resolved' | 'archived';
}

export class AdminMiraCentralUpdateFlowDto {
  @ApiProperty({
    enum: [
      'guest_marketplace',
      'business_setup',
      'support',
      'provider_help',
      'unknown',
    ],
  })
  @IsIn([
    'guest_marketplace',
    'business_setup',
    'support',
    'provider_help',
    'unknown',
  ])
  flow:
    | 'guest_marketplace'
    | 'business_setup'
    | 'support'
    | 'provider_help'
    | 'unknown';
}

export class AdminMiraCentralMetricsQueryDto {
  @ApiPropertyOptional({ enum: ['twilio_central', 'admin_dashboard'] })
  @IsOptional()
  @IsIn(['twilio_central', 'admin_dashboard'])
  source?: 'twilio_central' | 'admin_dashboard';

  @ApiPropertyOptional({ enum: ['sms', 'admin_test'] })
  @IsOptional()
  @IsIn(['sms', 'admin_test'])
  channel?: 'sms' | 'admin_test';

  @ApiPropertyOptional({
    description: 'Inclusive start date/time in ISO-8601 format',
  })
  @Type(() => Date)
  @IsOptional()
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({
    description: 'Exclusive end date/time in ISO-8601 format',
  })
  @Type(() => Date)
  @IsOptional()
  @IsDate()
  to?: Date;
}

export class AdminMiraCentralLeadsQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({ enum: ['new', 'qualified', 'contacted', 'converted', 'lost'] })
  @IsOptional()
  @IsIn(['new', 'qualified', 'contacted', 'converted', 'lost'])
  status?: 'new' | 'qualified' | 'contacted' | 'converted' | 'lost';

  @ApiPropertyOptional({ enum: ['twilio_central', 'admin_dashboard'] })
  @IsOptional()
  @IsIn(['twilio_central', 'admin_dashboard'])
  source?: 'twilio_central' | 'admin_dashboard';

  @ApiPropertyOptional({
    enum: ['createdAt', 'updatedAt', 'lastCapturedAt', 'businessName'],
    default: 'updatedAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'lastCapturedAt', 'businessName'])
  sortBy?: 'createdAt' | 'updatedAt' | 'lastCapturedAt' | 'businessName' =
    'updatedAt';
}

export class AdminMiraCentralSupportIntakesQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({ enum: ['support', 'provider_help'] })
  @IsOptional()
  @IsIn(['support', 'provider_help'])
  flow?: 'support' | 'provider_help';

  @ApiPropertyOptional({ enum: ['open', 'triaged', 'resolved', 'closed'] })
  @IsOptional()
  @IsIn(['open', 'triaged', 'resolved', 'closed'])
  status?: 'open' | 'triaged' | 'resolved' | 'closed';

  @ApiPropertyOptional({ enum: ['twilio_central', 'admin_dashboard'] })
  @IsOptional()
  @IsIn(['twilio_central', 'admin_dashboard'])
  source?: 'twilio_central' | 'admin_dashboard';

  @ApiPropertyOptional({
    enum: ['createdAt', 'updatedAt', 'lastCapturedAt', 'issueType'],
    default: 'updatedAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'lastCapturedAt', 'issueType'])
  sortBy?: 'createdAt' | 'updatedAt' | 'lastCapturedAt' | 'issueType' =
    'updatedAt';
}

export class AdminMiraCentralHandoffsQueryDto extends AdminListQueryDto {
  @ApiPropertyOptional({
    enum: [
      'guest_marketplace',
      'business_setup',
      'support',
      'provider_help',
      'unknown',
    ],
  })
  @IsOptional()
  @IsIn([
    'guest_marketplace',
    'business_setup',
    'support',
    'provider_help',
    'unknown',
  ])
  flow?:
    | 'guest_marketplace'
    | 'business_setup'
    | 'support'
    | 'provider_help'
    | 'unknown';

  @ApiPropertyOptional({
    enum: [
      'business_mira_guest_flow',
      'sales_demo',
      'sales_follow_up',
      'support_ops',
    ],
  })
  @IsOptional()
  @IsIn([
    'business_mira_guest_flow',
    'sales_demo',
    'sales_follow_up',
    'support_ops',
  ])
  handoffTarget?:
    | 'business_mira_guest_flow'
    | 'sales_demo'
    | 'sales_follow_up'
    | 'support_ops';

  @ApiPropertyOptional({ enum: ['ready', 'completed', 'cancelled'] })
  @IsOptional()
  @IsIn(['ready', 'completed', 'cancelled'])
  status?: 'ready' | 'completed' | 'cancelled';

  @ApiPropertyOptional({ enum: ['twilio_central', 'admin_dashboard'] })
  @IsOptional()
  @IsIn(['twilio_central', 'admin_dashboard'])
  source?: 'twilio_central' | 'admin_dashboard';

  @ApiPropertyOptional({
    enum: ['createdAt', 'updatedAt', 'lastPreparedAt', 'handoffTarget'],
    default: 'updatedAt',
  })
  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'lastPreparedAt', 'handoffTarget'])
  sortBy?: 'createdAt' | 'updatedAt' | 'lastPreparedAt' | 'handoffTarget' =
    'updatedAt';
}

export class AdminMiraCentralSummaryResponseDto {
  @ApiProperty()
  generatedAt: string;

  @ApiProperty({ required: false, nullable: true })
  periodStart?: string | null;

  @ApiProperty({ required: false, nullable: true })
  periodEnd?: string | null;

  @ApiProperty()
  totalConversations: number;

  @ApiProperty()
  activeConversations: number;

  @ApiProperty()
  totalMessages: number;

  @ApiProperty()
  totalLeads: number;

  @ApiProperty()
  qualifiedLeads: number;

  @ApiProperty()
  totalSupportIntakes: number;

  @ApiProperty()
  recommendationReadyConversations: number;
}

export class AdminMiraCentralFlowDistributionItemDto {
  @ApiProperty()
  flow: string;

  @ApiProperty()
  conversations: number;
}

export class AdminMiraCentralAnalyticsResponseDto {
  @ApiProperty()
  generatedAt: string;

  @ApiProperty({ required: false, nullable: true })
  periodStart?: string | null;

  @ApiProperty({ required: false, nullable: true })
  periodEnd?: string | null;

  @ApiProperty()
  conversationsStarted: number;

  @ApiProperty({ type: [AdminMiraCentralFlowDistributionItemDto] })
  flowDistribution: AdminMiraCentralFlowDistributionItemDto[];

  @ApiProperty()
  leadCaptureRate: number;

  @ApiProperty()
  supportEscalationRate: number;

  @ApiProperty()
  recommendationRate: number;

  @ApiProperty()
  averageLatencyMs: number;

  @ApiProperty()
  averageCostUsd: number;
}

export class AdminMiraCentralLeadListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  conversationId: string;

  @ApiProperty({ required: false, nullable: true })
  phoneNumber?: string | null;

  @ApiProperty({ required: false, nullable: true })
  displayName?: string | null;

  @ApiProperty()
  source: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  businessName?: string | null;

  @ApiProperty({ required: false, nullable: true })
  businessType?: string | null;

  @ApiProperty({ required: false, nullable: true })
  city?: string | null;

  @ApiProperty({ required: false, nullable: true })
  interest?: string | null;

  @ApiProperty({ required: false, nullable: true })
  summary?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastCapturedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}

export class AdminMiraCentralSupportIntakeListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  conversationId: string;

  @ApiProperty()
  flow: string;

  @ApiProperty()
  source: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  phoneNumber?: string | null;

  @ApiProperty({ required: false, nullable: true })
  displayName?: string | null;

  @ApiProperty({ required: false, nullable: true })
  accountType?: string | null;

  @ApiProperty({ required: false, nullable: true })
  issueType?: string | null;

  @ApiProperty({ required: false, nullable: true })
  issueSummary?: string | null;

  @ApiProperty({ required: false, nullable: true })
  businessName?: string | null;

  @ApiProperty({ required: false, nullable: true })
  providerTopic?: string | null;

  @ApiProperty({ required: false, nullable: true })
  urgency?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastCapturedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}

export class AdminMiraCentralHandoffListItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  conversationId: string;

  @ApiProperty()
  flow: string;

  @ApiProperty()
  source: string;

  @ApiProperty()
  handoffTarget: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  targetBusinessId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  targetProviderId?: string | null;

  @ApiProperty({ required: false, nullable: true, type: Object })
  context?: Record<string, unknown> | null;

  @ApiProperty({ required: false, nullable: true })
  firstPreparedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastPreparedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}

export class AdminMiraCentralHandoffDetailResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  conversationId: string;

  @ApiProperty()
  flow: string;

  @ApiProperty()
  source: string;

  @ApiProperty()
  handoffTarget: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false, nullable: true })
  targetBusinessId?: string | null;

  @ApiProperty({ required: false, nullable: true })
  targetProviderId?: string | null;

  @ApiProperty({ required: false, nullable: true, type: Object })
  context?: Record<string, unknown> | null;

  @ApiProperty({ required: false, nullable: true })
  firstPreparedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  lastPreparedAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  createdAt?: string | null;

  @ApiProperty({ required: false, nullable: true })
  updatedAt?: string | null;
}

class AdminMiraCentralOperationsPaginationDto {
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

export class AdminMiraCentralLeadsResponseDto {
  @ApiProperty({ type: [AdminMiraCentralLeadListItemDto] })
  data: AdminMiraCentralLeadListItemDto[];

  @ApiProperty({ type: AdminMiraCentralOperationsPaginationDto })
  pagination: AdminMiraCentralOperationsPaginationDto;
}

export class AdminMiraCentralSupportIntakesResponseDto {
  @ApiProperty({ type: [AdminMiraCentralSupportIntakeListItemDto] })
  data: AdminMiraCentralSupportIntakeListItemDto[];

  @ApiProperty({ type: AdminMiraCentralOperationsPaginationDto })
  pagination: AdminMiraCentralOperationsPaginationDto;
}

export class AdminMiraCentralHandoffsResponseDto {
  @ApiProperty({ type: [AdminMiraCentralHandoffListItemDto] })
  data: AdminMiraCentralHandoffListItemDto[];

  @ApiProperty({ type: AdminMiraCentralOperationsPaginationDto })
  pagination: AdminMiraCentralOperationsPaginationDto;
}
