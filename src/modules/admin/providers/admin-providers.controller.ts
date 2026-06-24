import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminProvidersService } from './admin-providers.service';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import {
  AdminProviderAvailabilityResponseDto,
  AdminProviderBookingsListResponseDto,
  AdminProviderBookingsQueryDto,
  AdminProviderDetailResponseDto,
  AdminProviderPerformanceQueryDto,
  AdminProviderPerformanceResponseDto,
  AdminProvidersListResponseDto,
  AdminProvidersQueryDto,
  AdminProviderTimeOffListResponseDto,
  AdminProviderTimeOffQueryDto,
} from './dto';
import {
  ApiNotFoundResponse,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';

@ApiTags('Admin Providers')
@Controller('admin/providers')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminProvidersController {
  constructor(
    private readonly adminProvidersService: AdminProvidersService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List providers and staff across businesses for admin visibility',
  })
  @ApiResponse({ status: 200, type: AdminProvidersListResponseDto })
  findAll(
    @Query() query: AdminProvidersQueryDto,
  ): Promise<AdminProvidersListResponseDto> {
    return this.adminProvidersService.findAll(query);
  }

  @Get(':providerId')
  @ApiOperation({
    summary: 'Get provider detail with business, user, services, and quick metrics',
  })
  @ApiResponse({ status: 200, type: AdminProviderDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Provider not found' })
  findOne(
    @Param('providerId') providerId: string,
  ): Promise<AdminProviderDetailResponseDto> {
    return this.adminProvidersService.findOne(providerId);
  }

  @Get(':providerId/bookings')
  @ApiOperation({
    summary: 'List bookings associated with a provider',
  })
  @ApiResponse({ status: 200, type: AdminProviderBookingsListResponseDto })
  getBookings(
    @Param('providerId') providerId: string,
    @Query() query: AdminProviderBookingsQueryDto,
  ): Promise<AdminProviderBookingsListResponseDto> {
    return this.adminProvidersService.getBookings(providerId, query);
  }

  @Get(':providerId/performance')
  @ApiOperation({
    summary: 'Get provider performance metrics for a selected period',
  })
  @ApiResponse({ status: 200, type: AdminProviderPerformanceResponseDto })
  getPerformance(
    @Param('providerId') providerId: string,
    @Query() query: AdminProviderPerformanceQueryDto,
  ): Promise<AdminProviderPerformanceResponseDto> {
    return this.adminProvidersService.getPerformance(providerId, query);
  }

  @Get(':providerId/availability')
  @ApiOperation({
    summary: 'Get provider weekly availability details',
  })
  @ApiResponse({ status: 200, type: AdminProviderAvailabilityResponseDto })
  getAvailability(
    @Param('providerId') providerId: string,
  ): Promise<AdminProviderAvailabilityResponseDto> {
    return this.adminProvidersService.getAvailability(providerId);
  }

  @Get(':providerId/time-off')
  @ApiOperation({
    summary: 'List provider time-off records',
  })
  @ApiResponse({ status: 200, type: AdminProviderTimeOffListResponseDto })
  getTimeOff(
    @Param('providerId') providerId: string,
    @Query() query: AdminProviderTimeOffQueryDto,
  ): Promise<AdminProviderTimeOffListResponseDto> {
    return this.adminProvidersService.getTimeOff(providerId, query);
  }
}
