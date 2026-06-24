import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from '../businesses/decorators/get-business-id.decorator';
import { DashboardOverviewQueryDto } from './dto/dashboard-overview-query.dto';
import { DashboardOverviewResponseDto } from './dto/dashboard-overview-response.dto';
import { DashboardAuditLogsQueryDto } from './dto/dashboard-audit-logs-query.dto';
import { DashboardAuditLogsResponseDto } from './dto/dashboard-audit-logs-response.dto';
import { DashboardService } from './dashboard.service';

@ApiTags('Dashboard')
@Controller('dashboard')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
@ApiHeader({
  name: 'X-Business-ID',
  description: 'Business ID',
  required: true,
})
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Get dashboard overview',
    description:
      'Returns top stats, recent activity, upcoming today bookings, and weekly summary in one request.',
  })
  @ApiResponse({
    status: 200,
    type: DashboardOverviewResponseDto,
  })
  async getOverview(
    @GetBusinessId() businessId: Types.ObjectId,
    @Query() query: DashboardOverviewQueryDto,
  ): Promise<DashboardOverviewResponseDto> {
    return this.dashboardService.getOverview(businessId, query);
  }

  @Get('audit-logs')
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({
    summary: 'Get business audit logs',
    description:
      'Returns filtered audit events for business actions, payment/integration events, and onboarding changes.',
  })
  @ApiResponse({
    status: 200,
    type: DashboardAuditLogsResponseDto,
  })
  async getAuditLogs(
    @GetBusinessId() businessId: Types.ObjectId,
    @Query() query: DashboardAuditLogsQueryDto,
  ): Promise<DashboardAuditLogsResponseDto> {
    return this.dashboardService.getAuditLogs(businessId, query);
  }
}
