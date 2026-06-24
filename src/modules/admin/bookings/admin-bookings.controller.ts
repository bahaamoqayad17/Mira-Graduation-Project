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
import { AdminBookingsService } from './admin-bookings.service';
import {
  AdminBookingDetailResponseDto,
  AdminBookingsListResponseDto,
  AdminBookingsQueryDto,
  AdminBookingsSummaryResponseDto,
} from './dto';

@ApiTags('Admin Bookings')
@Controller('admin/bookings')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminBookingsController {
  constructor(
    private readonly adminBookingsService: AdminBookingsService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List bookings across the platform for admin operations',
  })
  @ApiResponse({ status: 200, type: AdminBookingsListResponseDto })
  findAll(
    @Query() query: AdminBookingsQueryDto,
  ): Promise<AdminBookingsListResponseDto> {
    return this.adminBookingsService.findAll(query);
  }

  @Get('summary')
  @ApiOperation({
    summary: 'Get booking outcome summary for the selected admin filters',
  })
  @ApiResponse({ status: 200, type: AdminBookingsSummaryResponseDto })
  getSummary(
    @Query() query: AdminBookingsQueryDto,
  ): Promise<AdminBookingsSummaryResponseDto> {
    return this.adminBookingsService.getSummary(query);
  }

  @Get(':bookingId')
  @ApiOperation({
    summary: 'Get booking detail with linked business, customer, provider, payment, and conversation context',
  })
  @ApiResponse({ status: 200, type: AdminBookingDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Booking not found' })
  findOne(
    @Param('bookingId') bookingId: string,
  ): Promise<AdminBookingDetailResponseDto> {
    return this.adminBookingsService.findOne(bookingId);
  }
}
