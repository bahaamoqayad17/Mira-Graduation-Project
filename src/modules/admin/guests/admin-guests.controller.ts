import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminGuestsService } from './admin-guests.service';
import {
  AdminGuestBookingsQueryDto,
  AdminGuestBookingsResponseDto,
  AdminGuestConversationsQueryDto,
  AdminGuestConversationsResponseDto,
  AdminGuestDetailResponseDto,
  AdminGuestFeedbackQueryDto,
  AdminGuestFeedbackResponseDto,
  AdminGuestPaymentsQueryDto,
  AdminGuestPaymentsResponseDto,
  AdminGuestRelatedQueryDto,
  AdminGuestTimelineResponseDto,
  AdminGuestsListResponseDto,
  AdminGuestsQueryDto,
} from './dto';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';

@ApiTags('Admin Guests')
@Controller('admin/guests')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminGuestsController {
  constructor(private readonly adminGuestsService: AdminGuestsService) {}

  @Get()
  @ApiOperation({
    summary: 'List guests across all businesses for platform admin',
  })
  @ApiResponse({
    status: 200,
    type: AdminGuestsListResponseDto,
  })
  findAll(
    @Query() query: AdminGuestsQueryDto,
  ): Promise<AdminGuestsListResponseDto> {
    return this.adminGuestsService.findAll(query);
  }

  @Get(':customerId')
  @ApiOperation({
    summary: 'Get guest detail across business, booking, conversation, and billing data',
  })
  @ApiResponse({
    status: 200,
    type: AdminGuestDetailResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Guest not found',
  })
  findOne(
    @Param('customerId') customerId: string,
  ): Promise<AdminGuestDetailResponseDto> {
    return this.adminGuestsService.findOne(customerId);
  }

  @Get(':customerId/timeline')
  @ApiOperation({
    summary: 'Get guest timeline across bookings, conversations, payments, and feedback',
  })
  @ApiResponse({
    status: 200,
    type: AdminGuestTimelineResponseDto,
  })
  getTimeline(
    @Param('customerId') customerId: string,
    @Query() query: AdminGuestRelatedQueryDto,
  ): Promise<AdminGuestTimelineResponseDto> {
    return this.adminGuestsService.getTimeline(customerId, query);
  }

  @Get(':customerId/conversations')
  @ApiOperation({
    summary: 'List guest conversations across their business context',
  })
  @ApiResponse({
    status: 200,
    type: AdminGuestConversationsResponseDto,
  })
  getConversations(
    @Param('customerId') customerId: string,
    @Query() query: AdminGuestConversationsQueryDto,
  ): Promise<AdminGuestConversationsResponseDto> {
    return this.adminGuestsService.getConversations(customerId, query);
  }

  @Get(':customerId/bookings')
  @ApiOperation({
    summary: 'List guest booking history',
  })
  @ApiResponse({
    status: 200,
    type: AdminGuestBookingsResponseDto,
  })
  getBookings(
    @Param('customerId') customerId: string,
    @Query() query: AdminGuestBookingsQueryDto,
  ): Promise<AdminGuestBookingsResponseDto> {
    return this.adminGuestsService.getBookings(customerId, query);
  }

  @Get(':customerId/payments')
  @ApiOperation({
    summary: 'List guest payments',
  })
  @ApiResponse({
    status: 200,
    type: AdminGuestPaymentsResponseDto,
  })
  getPayments(
    @Param('customerId') customerId: string,
    @Query() query: AdminGuestPaymentsQueryDto,
  ): Promise<AdminGuestPaymentsResponseDto> {
    return this.adminGuestsService.getPayments(customerId, query);
  }

  @Get(':customerId/feedback')
  @ApiOperation({
    summary: 'List guest feedback submissions',
  })
  @ApiResponse({
    status: 200,
    type: AdminGuestFeedbackResponseDto,
  })
  getFeedback(
    @Param('customerId') customerId: string,
    @Query() query: AdminGuestFeedbackQueryDto,
  ): Promise<AdminGuestFeedbackResponseDto> {
    return this.adminGuestsService.getFeedback(customerId, query);
  }
}
