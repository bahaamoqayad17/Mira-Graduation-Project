import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiHeader,
} from '@nestjs/swagger';
import { BookingsService } from './bookings.service';
import { AvailabilityService } from './availability.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { BookingResponseDto } from './dto/booking-response.dto';
import { AvailabilityResponseDto } from './dto/availability-response.dto';
import { ProvidersResponseDto } from './dto/providers-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from '../businesses/decorators/get-business-id.decorator';
import { Types } from 'mongoose';

@ApiTags('Bookings')
@Controller('bookings')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
@ApiHeader({
  name: 'X-Business-ID',
  description: 'Business ID',
  required: true,
})
export class BookingsController {
  constructor(
    private readonly bookingsService: BookingsService,
    private readonly availabilityService: AvailabilityService,
  ) {}

  @Get('availability')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Get available time slots',
    description:
      'Returns available slots for a date. Supports both single service (serviceId) or multiple services (serviceIds array). For multiple services, slots show total duration and individual service timing.',
  })
  @ApiQuery({ name: 'date', required: true, example: '2024-01-15' })
  @ApiQuery({
    name: 'serviceId',
    required: false,
    description: 'Single service ID. Use this OR serviceIds array (not both)',
  })
  @ApiQuery({
    name: 'serviceIds',
    required: false,
    description:
      'Comma-separated service IDs (max 2). Use this OR serviceId (not both). Services will be booked consecutively.',
    example: 'service1,service2',
  })
  @ApiQuery({ name: 'providerId', required: false })
  @ApiResponse({ status: 200, type: AvailabilityResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  async getAvailability(
    @GetBusinessId() businessId: Types.ObjectId,
    @Query('date') date: string,
    @Query('serviceId') serviceId?: string,
    @Query('serviceIds') serviceIds?: string,
    @Query('providerId') providerId?: string,
  ): Promise<AvailabilityResponseDto> {
    // Parse serviceIds if provided (comma-separated)
    let serviceIdOrIds: string | string[];

    if (serviceIds) {
      // Multiple services - parse comma-separated string
      serviceIdOrIds = serviceIds.split(',').map((id) => id.trim());
    } else if (serviceId) {
      // Single service
      serviceIdOrIds = serviceId;
    } else {
      throw new BadRequestException(
        'Either serviceId or serviceIds is required',
      );
    }

    return this.availabilityService.getAvailableSlots(
      businessId,
      date,
      serviceIdOrIds,
      providerId,
    );
  }

  @Get('providers')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Get available providers/staff',
    description:
      'Returns list of available providers for a date, optionally filtered by service',
  })
  @ApiQuery({ name: 'date', required: true, example: '2024-01-15' })
  @ApiQuery({ name: 'serviceId', required: false })
  @ApiResponse({ status: 200, type: ProvidersResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid request parameters' })
  async getProviders(
    @GetBusinessId() businessId: Types.ObjectId,
    @Query('date') date: string,
    @Query('serviceId') serviceId?: string,
  ) {
    return this.availabilityService.getAvailableProviders(
      businessId,
      date,
      serviceId,
    );
  }

  @Post()
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Create booking(s)',
    description:
      'Creates a single booking or multiple consecutive bookings. Supports both single service (service) or multiple services (services array). Duration and amount are auto-calculated from service(s).',
  })
  @ApiResponse({
    status: 201,
    description: 'Single booking created',
    type: BookingResponseDto,
  })
  @ApiResponse({
    status: 201,
    description: 'Multiple bookings created',
    type: [BookingResponseDto],
  })
  @ApiResponse({ status: 400, description: 'Slot is no longer available' })
  async create(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() createBookingDto: CreateBookingDto,
  ) {
    return this.bookingsService.create(createBookingDto, businessId);
  }

  @Get()
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'Get all bookings for the business' })
  @ApiResponse({ status: 200, type: [BookingResponseDto] })
  findAll(@GetBusinessId() businessId: Types.ObjectId) {
    return this.bookingsService.findAll(businessId);
  }

  @Get(':id')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'Get a booking by ID' })
  @ApiResponse({ status: 200, type: BookingResponseDto })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  findOne(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
  ) {
    return this.bookingsService.findOne(id, businessId);
  }

  @Patch(':id')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'Update a booking' })
  @ApiResponse({ status: 200, type: BookingResponseDto })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  update(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
    @Body() updateBookingDto: UpdateBookingDto,
  ) {
    return this.bookingsService.update(id, updateBookingDto, businessId);
  }

  @Patch(':id/check-in')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary:
      'Check in a booking and mark the appointment as in progress',
  })
  @ApiResponse({ status: 200, type: BookingResponseDto })
  @ApiResponse({
    status: 400,
    description: 'Booking cannot be checked in from its current status',
  })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  checkIn(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
  ) {
    return this.bookingsService.checkIn(id, businessId);
  }

  @Patch(':id/check-out')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary:
      'Check out a booking, mark it completed, and store the finish timestamp',
  })
  @ApiResponse({ status: 200, type: BookingResponseDto })
  @ApiResponse({
    status: 400,
    description: 'Booking must be checked in before it can be checked out',
  })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  checkOut(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
  ) {
    return this.bookingsService.checkOut(id, businessId);
  }

  @Delete(':id')
  @MemberRoles('admin', 'owner')
  @ApiOperation({ summary: 'Cancel/Delete a booking' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  remove(@GetBusinessId() businessId: Types.ObjectId, @Param('id') id: string) {
    return this.bookingsService.remove(id, businessId);
  }
}
