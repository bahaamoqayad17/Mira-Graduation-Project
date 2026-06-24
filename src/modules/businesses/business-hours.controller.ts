import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { BusinessHoursService } from './business-hours.service';
import { UpdateBusinessHoursDto } from './dto/update-business-hours.dto';
import { BusinessHoursResponseDto } from './dto/business-hours-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from './decorators/get-business-id.decorator';
import { Types } from 'mongoose';

@ApiTags('Business Availability')
@Controller('business/availability')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
@ApiHeader({
  name: 'X-Business-ID',
  description: 'Business ID',
  required: true,
})
export class BusinessHoursController {
  constructor(private readonly businessHoursService: BusinessHoursService) {}

  @Get()
  @ApiOperation({
    summary: 'Get business hours/availability',
    description: 'Returns the business hours for the specified business',
  })
  @ApiResponse({ status: 200, type: BusinessHoursResponseDto })
  @ApiResponse({
    status: 404,
    description: 'Business hours not found',
  })
  findOne(@GetBusinessId() businessId: Types.ObjectId) {
    return this.businessHoursService.findOne(businessId);
  }
  @Patch()
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({ summary: 'Update business hours' })
  @ApiResponse({ status: 200, type: BusinessHoursResponseDto })
  @ApiResponse({
    status: 404,
    description: 'Business hours not found',
  })
  update(
    @GetBusinessId() businessId: Types.ObjectId,
    @Body() updateBusinessHoursDto: UpdateBusinessHoursDto,
  ) {
    return this.businessHoursService.update(businessId, updateBusinessHoursDto);
  }
}
