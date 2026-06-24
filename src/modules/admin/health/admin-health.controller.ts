import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import {
  AdminHealthSummaryResponse,
  AdminIntegrationsResponse,
  AdminJobsHealthResponse,
  AdminMessagingHealthResponse,
  AdminWebhooksResponse,
} from '../common/types';
import { AdminHealthService } from './admin-health.service';

@ApiTags('Admin Health')
@Controller('admin/health')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminHealthController {
  constructor(private readonly adminHealthService: AdminHealthService) {}

  @Get()
  @ApiOperation({
    summary: 'Get platform admin health summary for core services',
  })
  @ApiResponse({ status: 200 })
  check(): Promise<AdminHealthSummaryResponse> {
    return this.adminHealthService.check();
  }

  @Get('services')
  @ApiOperation({
    summary: 'Get detailed platform service health statuses',
  })
  @ApiResponse({ status: 200 })
  getServices(): Promise<AdminHealthSummaryResponse> {
    return this.adminHealthService.getServices();
  }

  @Get('integrations')
  @ApiOperation({
    summary: 'Get integration health for Stripe, Twilio, Square, OpenRouter, and Qdrant',
  })
  @ApiResponse({ status: 200 })
  getIntegrations(): Promise<AdminIntegrationsResponse> {
    return this.adminHealthService.getIntegrations();
  }

  @Get('webhooks')
  @ApiOperation({
    summary: 'Get webhook configuration and readiness health',
  })
  @ApiResponse({ status: 200 })
  getWebhooks(): Promise<AdminWebhooksResponse> {
    return this.adminHealthService.getWebhooks();
  }

  @Get('messaging')
  @ApiOperation({
    summary: 'Get recent messaging health and provider delivery summary',
  })
  @ApiResponse({ status: 200 })
  getMessaging(): Promise<AdminMessagingHealthResponse> {
    return this.adminHealthService.getMessaging();
  }

  @Get('jobs')
  @ApiOperation({
    summary: 'Get health of scheduled background jobs',
  })
  @ApiResponse({ status: 200 })
  getJobs(): Promise<AdminJobsHealthResponse> {
    return this.adminHealthService.getJobs();
  }
}
