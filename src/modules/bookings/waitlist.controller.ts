import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { WaitlistService } from './waitlist.service';
import { CreateWaitlistDto } from './dto/create-waitlist.dto';
import { UpdateWaitlistStatusDto } from './dto/update-waitlist-status.dto';
import { ChangeWaitlistOrderDto } from './dto/change-waitlist-order.dto';
import { WaitlistResponseDto } from './dto/waitlist-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from '../businesses/decorators/get-business-id.decorator';

@ApiTags('Waitlist')
@Controller('waitlist')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
@ApiHeader({
  name: 'X-Business-ID',
  description: 'Business ID',
  required: true,
})
export class WaitlistController {
  constructor(private readonly waitlistService: WaitlistService) {}

  @Post()
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'Add a person to the waitlist' })
  @ApiResponse({ status: 201, type: WaitlistResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  create(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() createWaitlistDto: CreateWaitlistDto,
  ) {
    return this.waitlistService.create(businessId, createWaitlistDto);
  }

  @Get()
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Get all waitlist entries',
    description:
      'Returns all waitlist entries for the business, sorted by order then createdAt.',
  })
  @ApiResponse({ status: 200, type: [WaitlistResponseDto] })
  findAll(@GetBusinessId() businessId: Types.ObjectId) {
    return this.waitlistService.findAll(businessId);
  }

  @Get(':id')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'Get a waitlist entry by ID' })
  @ApiResponse({ status: 200, type: WaitlistResponseDto })
  @ApiResponse({ status: 404, description: 'Waitlist entry not found' })
  findOne(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
  ) {
    return this.waitlistService.findOne(id, businessId);
  }

  @Patch(':id/status')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Update waitlist entry status',
    description: 'Set status to waiting, notified, booked, or expired.',
  })
  @ApiResponse({ status: 200, type: WaitlistResponseDto })
  @ApiResponse({ status: 404, description: 'Waitlist entry not found' })
  updateStatus(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
    @Body() updateWaitlistStatusDto: UpdateWaitlistStatusDto,
  ) {
    return this.waitlistService.updateStatus(
      id,
      businessId,
      updateWaitlistStatusDto,
    );
  }

  @Patch(':id/order')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({
    summary: 'Change waitlist entry order',
    description:
      'Move the entry to a new position (0-based). Other entries are reordered accordingly.',
  })
  @ApiResponse({ status: 200, type: WaitlistResponseDto })
  @ApiResponse({ status: 404, description: 'Waitlist entry not found' })
  changeOrder(
    @GetBusinessId() businessId: Types.ObjectId,
    @Param('id') id: string,
    @Body() changeWaitlistOrderDto: ChangeWaitlistOrderDto,
  ) {
    return this.waitlistService.changeOrder(
      id,
      businessId,
      changeWaitlistOrderDto,
    );
  }
}
