import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminBusinessesService } from './admin-businesses.service';
import {
  AdminBusinessDetailResponseDto,
  AdminBusinessMiraStatusUpdateDto,
  AdminBusinessesListResponseDto,
  AdminBusinessesQueryDto,
  AdminBusinessStatusUpdateDto,
  AdminBusinessSummaryResponseDto,
  AdminBusinessUsageResponseDto,
} from './dto';

@ApiTags('Admin Businesses')
@Controller('admin/businesses')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminBusinessesController {
  constructor(
    private readonly adminBusinessesService: AdminBusinessesService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List businesses across the platform for admin operations',
  })
  @ApiResponse({ status: 200, type: AdminBusinessesListResponseDto })
  findAll(
    @Query() query: AdminBusinessesQueryDto,
  ): Promise<AdminBusinessesListResponseDto> {
    return this.adminBusinessesService.findAll(query);
  }

  @Get(':businessId')
  @ApiOperation({
    summary: 'Get admin business detail',
  })
  @ApiResponse({ status: 200, type: AdminBusinessDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Business not found' })
  findOne(
    @Param('businessId') businessId: string,
  ): Promise<AdminBusinessDetailResponseDto> {
    return this.adminBusinessesService.findOne(businessId);
  }

  @Get(':businessId/summary')
  @ApiOperation({
    summary: 'Get business summary metrics for admin detail page',
  })
  @ApiResponse({ status: 200, type: AdminBusinessSummaryResponseDto })
  getSummary(
    @Param('businessId') businessId: string,
  ): Promise<AdminBusinessSummaryResponseDto> {
    return this.adminBusinessesService.getSummary(businessId);
  }

  @Get(':businessId/usage')
  @ApiOperation({
    summary: 'Get business usage metrics for the current month',
  })
  @ApiResponse({ status: 200, type: AdminBusinessUsageResponseDto })
  getUsage(
    @Param('businessId') businessId: string,
  ): Promise<AdminBusinessUsageResponseDto> {
    return this.adminBusinessesService.getUsage(businessId);
  }

  @Patch(':businessId/status')
  @ApiOperation({
    summary: 'Update business lifecycle status',
  })
  @ApiResponse({ status: 200, type: AdminBusinessDetailResponseDto })
  updateStatus(
    @Param('businessId') businessId: string,
    @Body() body: AdminBusinessStatusUpdateDto,
    @Req() req: any,
  ): Promise<AdminBusinessDetailResponseDto> {
    return this.adminBusinessesService.updateStatus(
      businessId,
      body.status,
      req?.user?._id,
    );
  }

  @Patch(':businessId/mira-status')
  @ApiOperation({
    summary: 'Update Mira operational status for a business',
  })
  @ApiResponse({ status: 200, type: AdminBusinessDetailResponseDto })
  updateMiraStatus(
    @Param('businessId') businessId: string,
    @Body() body: AdminBusinessMiraStatusUpdateDto,
    @Req() req: any,
  ): Promise<AdminBusinessDetailResponseDto> {
    return this.adminBusinessesService.updateMiraStatus(
      businessId,
      body.miraStatus,
      req?.user?._id,
    );
  }
}
