import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminMessagingService } from './admin-messaging.service';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import {
  AdminMessagingBusinessesQueryDto,
  AdminMessagingBusinessesResponseDto,
  AdminMessagingCostsResponseDto,
  AdminMessagingFailuresResponseDto,
  AdminMessagingMessagesQueryDto,
  AdminMessagingMessagesResponseDto,
  AdminMessagingProvidersResponseDto,
  AdminMessagingQueryDto,
  AdminMessagingSummaryResponseDto,
} from './dto';

@ApiTags('Admin Messaging')
@Controller('admin/messaging')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminMessagingController {
  constructor(
    private readonly adminMessagingService: AdminMessagingService,
  ) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Get admin messaging summary metrics and channel/provider breakdowns',
  })
  @ApiResponse({ status: 200, type: AdminMessagingSummaryResponseDto })
  getSummary(
    @Query() query: AdminMessagingQueryDto,
  ): Promise<AdminMessagingSummaryResponseDto> {
    return this.adminMessagingService.getSummary(query);
  }

  @Get('providers')
  @ApiOperation({
    summary: 'Compare messaging providers across volume, delivery, and cost',
  })
  @ApiResponse({ status: 200, type: AdminMessagingProvidersResponseDto })
  getProviders(
    @Query() query: AdminMessagingQueryDto,
  ): Promise<AdminMessagingProvidersResponseDto> {
    return this.adminMessagingService.getProviders(query);
  }

  @Get('failures')
  @ApiOperation({
    summary: 'List failed or undelivered outbound messages',
  })
  @ApiResponse({ status: 200, type: AdminMessagingFailuresResponseDto })
  getFailures(
    @Query() query: AdminMessagingMessagesQueryDto,
  ): Promise<AdminMessagingFailuresResponseDto> {
    return this.adminMessagingService.getFailures(query);
  }

  @Get('businesses')
  @ApiOperation({
    summary: 'List messaging activity by business',
  })
  @ApiResponse({ status: 200, type: AdminMessagingBusinessesResponseDto })
  getBusinesses(
    @Query() query: AdminMessagingBusinessesQueryDto,
  ): Promise<AdminMessagingBusinessesResponseDto> {
    return this.adminMessagingService.getBusinesses(query);
  }

  @Get('costs')
  @ApiOperation({
    summary: 'Get messaging cost trends and provider cost breakdowns',
  })
  @ApiResponse({ status: 200, type: AdminMessagingCostsResponseDto })
  getCosts(
    @Query() query: AdminMessagingQueryDto,
  ): Promise<AdminMessagingCostsResponseDto> {
    return this.adminMessagingService.getCosts(query);
  }

  @Get('messages')
  @ApiOperation({
    summary: 'List messaging records with provider and delivery metadata',
  })
  @ApiResponse({ status: 200, type: AdminMessagingMessagesResponseDto })
  getMessages(
    @Query() query: AdminMessagingMessagesQueryDto,
  ): Promise<AdminMessagingMessagesResponseDto> {
    return this.adminMessagingService.getMessages(query);
  }
}
