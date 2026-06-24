import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminRevenueService } from './admin-revenue.service';
import {
  AdminRevenueBusinessesQueryDto,
  AdminRevenueBusinessesResponseDto,
  AdminRevenueChurnResponseDto,
  AdminRevenueListQueryDto,
  AdminRevenueMrrResponseDto,
  AdminRevenueQueryDto,
  AdminRevenueSummaryResponseDto,
  AdminRevenueTrialsResponseDto,
  AdminRevenueUsageRevenueResponseDto,
} from './dto';

@ApiTags('Admin Revenue')
@Controller('admin/revenue')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminRevenueController {
  constructor(private readonly adminRevenueService: AdminRevenueService) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Get SaaS revenue summary metrics for the admin dashboard',
  })
  @ApiResponse({ status: 200, type: AdminRevenueSummaryResponseDto })
  getSummary(
    @Query() query: AdminRevenueQueryDto,
  ): Promise<AdminRevenueSummaryResponseDto> {
    return this.adminRevenueService.getSummary(query);
  }

  @Get('mrr')
  @ApiOperation({
    summary: 'Get MRR and ARR trend data based on current subscription pricing state',
  })
  @ApiResponse({ status: 200, type: AdminRevenueMrrResponseDto })
  getMrr(
    @Query() query: AdminRevenueQueryDto,
  ): Promise<AdminRevenueMrrResponseDto> {
    return this.adminRevenueService.getMrr(query);
  }

  @Get('usage-revenue')
  @ApiOperation({
    summary: 'Get confirmed-booking usage revenue estimates for the selected period',
  })
  @ApiResponse({ status: 200, type: AdminRevenueUsageRevenueResponseDto })
  getUsageRevenue(
    @Query() query: AdminRevenueQueryDto,
  ): Promise<AdminRevenueUsageRevenueResponseDto> {
    return this.adminRevenueService.getUsageRevenue(query);
  }

  @Get('businesses')
  @ApiOperation({
    summary: 'List businesses ranked by estimated revenue contribution',
  })
  @ApiResponse({ status: 200, type: AdminRevenueBusinessesResponseDto })
  getBusinesses(
    @Query() query: AdminRevenueBusinessesQueryDto,
  ): Promise<AdminRevenueBusinessesResponseDto> {
    return this.adminRevenueService.getBusinesses(query);
  }

  @Get('churn')
  @ApiOperation({
    summary: 'Get churn and at-risk revenue visibility for subscriptions and businesses',
  })
  @ApiResponse({ status: 200, type: AdminRevenueChurnResponseDto })
  getChurn(
    @Query() query: AdminRevenueListQueryDto,
  ): Promise<AdminRevenueChurnResponseDto> {
    return this.adminRevenueService.getChurn(query);
  }

  @Get('trials')
  @ApiOperation({
    summary: 'Get trial pipeline visibility and estimated trial conversion signals',
  })
  @ApiResponse({ status: 200, type: AdminRevenueTrialsResponseDto })
  getTrials(
    @Query() query: AdminRevenueListQueryDto,
  ): Promise<AdminRevenueTrialsResponseDto> {
    return this.adminRevenueService.getTrials(query);
  }
}
