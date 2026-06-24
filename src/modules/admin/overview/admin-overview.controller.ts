import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminOverviewService } from './admin-overview.service';
import { AdminOverviewQueryDto, AdminOverviewResponseDto } from './dto';

@ApiTags('Admin Overview')
@Controller('admin/overview')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminOverviewController {
  constructor(private readonly adminOverviewService: AdminOverviewService) {}

  @Get()
  @ApiOperation({
    summary: 'Get platform overview for the admin dashboard homepage',
  })
  @ApiResponse({ status: 200, type: AdminOverviewResponseDto })
  getOverview(
    @Query() query: AdminOverviewQueryDto,
  ): Promise<AdminOverviewResponseDto> {
    return this.adminOverviewService.getOverview(query);
  }
}
