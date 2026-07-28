import {
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { GetUser } from '../../auth/decorators/get-user.decorator';
import { GetMember } from '../../auth/decorators/get-member.decorator';
import { GetBusinessId } from '../businesses/decorators/get-business-id.decorator';
import { MemberDocument } from '../users/schemas/member.schema';
import { ProviderAvailabilityService } from './provider-availability.service';
import { ProviderBookingsService } from './provider-bookings.service';
import { ProviderBusinessesService } from './provider-businesses.service';
import { ProviderDashboardService } from './provider-dashboard.service';
import { ProviderEarningsService } from './provider-earnings.service';
import { ProviderGuestsService } from './provider-guests.service';
import { ProviderWaitlistService } from './provider-waitlist.service';
import { ProviderBookingsQueryDto } from './dto/provider-bookings-query.dto';
import { ProviderBookingsSummaryQueryDto } from './dto/provider-bookings-summary-query.dto';
import {
  ProviderEarningsQueryDto,
  ProviderEarningsTimeseriesQueryDto,
} from './dto/provider-earnings-query.dto';
import { ProviderGuestsQueryDto } from './dto/provider-guests-query.dto';
import { ProviderOverviewQueryDto } from './dto/provider-overview-query.dto';
import { ProviderWaitlistQueryDto } from './dto/provider-waitlist-query.dto';
import { UpdateProviderServicesDto } from './dto/update-provider-services.dto';
import { ProviderMemberGuard } from './guards/provider-member.guard';
import { ProviderServicesService } from './provider-services.service';
import { UpdateAvailabilityDto } from '../businesses/dto/update-availability.dto';

@ApiTags('Provider')
@Controller('provider')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ProviderController {
  constructor(
    private readonly providerBusinessesService: ProviderBusinessesService,
    private readonly providerDashboardService: ProviderDashboardService,
    private readonly providerBookingsService: ProviderBookingsService,
    private readonly providerAvailabilityService: ProviderAvailabilityService,
    private readonly providerServicesService: ProviderServicesService,
    private readonly providerWaitlistService: ProviderWaitlistService,
    private readonly providerGuestsService: ProviderGuestsService,
    private readonly providerEarningsService: ProviderEarningsService,
  ) {}

  @Get('businesses')
  @ApiOperation({
    summary: 'List businesses where the authenticated user is an active provider',
  })
  async getBusinesses(@GetUser() user: { _id: Types.ObjectId | string }) {
    return this.providerBusinessesService.listForUser(String(user._id));
  }

  @Get('dashboard/overview')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'Get provider dashboard overview' })
  async getOverview(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
    @Query() query: ProviderOverviewQueryDto,
  ) {
    return this.providerDashboardService.getOverview(businessId, member, query);
  }

  @Get('bookings/summary')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'Get provider bookings summary' })
  async getBookingsSummary(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
    @Query() query: ProviderBookingsSummaryQueryDto,
  ) {
    return this.providerBookingsService.getSummary(businessId, member, query);
  }

  @Get('bookings')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'List provider bookings' })
  async getBookings(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
    @Query() query: ProviderBookingsQueryDto,
  ) {
    return this.providerBookingsService.getBookings(businessId, member, query);
  }

  @Post('bookings/:bookingId/check-in')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'Check in a provider booking' })
  async checkIn(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
    @Param('bookingId') bookingId: string,
  ) {
    return this.providerBookingsService.checkIn(businessId, member, bookingId);
  }

  @Post('bookings/:bookingId/check-out')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'Check out a provider booking' })
  async checkOut(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
    @Param('bookingId') bookingId: string,
  ) {
    return this.providerBookingsService.checkOut(businessId, member, bookingId);
  }

  @Get('services')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'Get provider services page data' })
  async getServices(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
  ) {
    return this.providerServicesService.getServicesPage(businessId, member);
  }

  @Get('waitlist/summary')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'Get provider waitlist summary' })
  async getWaitlistSummary(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
  ) {
    return this.providerWaitlistService.getSummary(businessId, member);
  }

  @Get('waitlist')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'List provider-relevant waitlist entries' })
  async getWaitlist(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
    @Query() query: ProviderWaitlistQueryDto,
  ) {
    return this.providerWaitlistService.getList(businessId, member, query);
  }

  @Get('guests/summary')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'Get provider guest summary' })
  async getGuestSummary(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
  ) {
    return this.providerGuestsService.getSummary(businessId, member);
  }

  @Get('guests')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'List provider guests' })
  async getGuests(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
    @Query() query: ProviderGuestsQueryDto,
  ) {
    return this.providerGuestsService.getGuests(businessId, member, query);
  }

  @Get('earnings/summary')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'Get provider earnings summary' })
  async getEarningsSummary(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
    @Query() query: ProviderEarningsQueryDto,
  ) {
    return this.providerEarningsService.getSummary(businessId, member, query);
  }

  @Get('earnings/timeseries')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'Get provider earnings timeseries' })
  async getEarningsTimeseries(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
    @Query() query: ProviderEarningsTimeseriesQueryDto,
  ) {
    return this.providerEarningsService.getTimeseries(
      businessId,
      member,
      query,
    );
  }

  @Patch('services')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'Update provider assigned services' })
  async updateServices(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
    @Body() dto: UpdateProviderServicesDto,
  ) {
    return this.providerServicesService.updateAssignedServices(
      businessId,
      member,
      dto.serviceIds,
    );
  }

  @Get('availability')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'Get provider availability page data' })
  async getAvailability(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
  ) {
    return this.providerAvailabilityService.getAvailabilityPage(
      businessId,
      member,
    );
  }

  @Patch('availability')
  @UseGuards(ProviderMemberGuard)
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Selected business ID',
    required: true,
  })
  @ApiOperation({ summary: 'Update provider availability' })
  async updateAvailability(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetMember() member: MemberDocument,
    @Body() dto: UpdateAvailabilityDto,
  ) {
    return this.providerAvailabilityService.updateAvailability(
      businessId,
      member,
      dto,
    );
  }
}
