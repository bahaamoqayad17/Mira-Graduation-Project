import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminMiraService } from './admin-mira.service';
import {
  AdminMiraBusinessesResponseDto,
  AdminMiraCostsResponseDto,
  AdminMiraExpensiveConversationsResponseDto,
  AdminMiraFailuresResponseDto,
  AdminMiraModelUsageResponseDto,
  AdminMiraQueryDto,
  AdminMiraRankedQueryDto,
  AdminMiraSummaryResponseDto,
  AdminMiraToolUsageResponseDto,
  AdminMiraUsageResponseDto,
} from './dto';

@ApiTags('Admin Mira')
@Controller('admin/mira')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminMiraController {
  constructor(private readonly adminMiraService: AdminMiraService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get high-level Mira usage and cost summary' })
  @ApiResponse({ status: 200, type: AdminMiraSummaryResponseDto })
  getSummary(
    @Query() query: AdminMiraQueryDto,
  ): Promise<AdminMiraSummaryResponseDto> {
    return this.adminMiraService.getSummary(query);
  }

  @Get('usage')
  @ApiOperation({ summary: 'Get Mira usage trends across the selected period' })
  @ApiResponse({ status: 200, type: AdminMiraUsageResponseDto })
  getUsage(
    @Query() query: AdminMiraQueryDto,
  ): Promise<AdminMiraUsageResponseDto> {
    return this.adminMiraService.getUsage(query);
  }

  @Get('costs')
  @ApiOperation({ summary: 'Get Mira cost trends and cost breakdowns' })
  @ApiResponse({ status: 200, type: AdminMiraCostsResponseDto })
  getCosts(
    @Query() query: AdminMiraQueryDto,
  ): Promise<AdminMiraCostsResponseDto> {
    return this.adminMiraService.getCosts(query);
  }

  @Get('expensive-conversations')
  @ApiOperation({ summary: 'List the most expensive AI conversations' })
  @ApiResponse({
    status: 200,
    type: AdminMiraExpensiveConversationsResponseDto,
  })
  getExpensiveConversations(
    @Query() query: AdminMiraRankedQueryDto,
  ): Promise<AdminMiraExpensiveConversationsResponseDto> {
    return this.adminMiraService.getExpensiveConversations(query);
  }

  @Get('failures')
  @ApiOperation({ summary: 'List failed or partial Mira executions' })
  @ApiResponse({ status: 200, type: AdminMiraFailuresResponseDto })
  getFailures(
    @Query() query: AdminMiraRankedQueryDto,
  ): Promise<AdminMiraFailuresResponseDto> {
    return this.adminMiraService.getFailures(query);
  }

  @Get('model-usage')
  @ApiOperation({ summary: 'Get model-level usage and cost breakdowns' })
  @ApiResponse({ status: 200, type: AdminMiraModelUsageResponseDto })
  getModelUsage(
    @Query() query: AdminMiraQueryDto,
  ): Promise<AdminMiraModelUsageResponseDto> {
    return this.adminMiraService.getModelUsage(query);
  }

  @Get('tool-usage')
  @ApiOperation({ summary: 'Get tool-level usage and success breakdowns' })
  @ApiResponse({ status: 200, type: AdminMiraToolUsageResponseDto })
  getToolUsage(
    @Query() query: AdminMiraQueryDto,
  ): Promise<AdminMiraToolUsageResponseDto> {
    return this.adminMiraService.getToolUsage(query);
  }

  @Get('businesses')
  @ApiOperation({ summary: 'Get business-level Mira usage breakdowns' })
  @ApiResponse({ status: 200, type: AdminMiraBusinessesResponseDto })
  getBusinesses(
    @Query() query: AdminMiraQueryDto,
  ): Promise<AdminMiraBusinessesResponseDto> {
    return this.adminMiraService.getBusinesses(query);
  }
}
