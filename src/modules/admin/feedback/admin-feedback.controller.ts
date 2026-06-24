import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminFeedbackService } from './admin-feedback.service';
import {
  AdminFeedbackCustomerQueryDto,
  AdminFeedbackCustomerResponseDto,
  AdminFeedbackDetailResponseDto,
  AdminFeedbackProviderQueryDto,
  AdminFeedbackProviderResponseDto,
  AdminFeedbackSummaryResponseDto,
} from './dto';

@ApiTags('Admin Feedback')
@Controller('admin/feedback')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminFeedbackController {
  constructor(private readonly adminFeedbackService: AdminFeedbackService) {}

  @Get('summary')
  @ApiOperation({ summary: 'Get feedback summary across customer and provider submissions' })
  @ApiResponse({ status: 200, type: AdminFeedbackSummaryResponseDto })
  getSummary(): Promise<AdminFeedbackSummaryResponseDto> {
    return this.adminFeedbackService.getSummary();
  }

  @Get('customer')
  @ApiOperation({ summary: 'List customer feedback submissions' })
  @ApiResponse({ status: 200, type: AdminFeedbackCustomerResponseDto })
  getCustomer(
    @Query() query: AdminFeedbackCustomerQueryDto,
  ): Promise<AdminFeedbackCustomerResponseDto> {
    return this.adminFeedbackService.getCustomer(query);
  }

  @Get('provider')
  @ApiOperation({ summary: 'List provider feedback submissions' })
  @ApiResponse({ status: 200, type: AdminFeedbackProviderResponseDto })
  getProvider(
    @Query() query: AdminFeedbackProviderQueryDto,
  ): Promise<AdminFeedbackProviderResponseDto> {
    return this.adminFeedbackService.getProvider(query);
  }

  @Get(':feedbackId')
  @ApiOperation({ summary: 'Get feedback detail by id across customer and provider collections' })
  @ApiResponse({ status: 200, type: AdminFeedbackDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Feedback not found' })
  getDetail(
    @Param('feedbackId') feedbackId: string,
  ): Promise<AdminFeedbackDetailResponseDto> {
    return this.adminFeedbackService.getDetail(feedbackId);
  }
}
