import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { ServiceResponseDto } from './dto/service-response.dto';
import { ServicesByCategoryResponseDto } from './dto/services-by-category-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from '../businesses/decorators/get-business-id.decorator';
import { Types } from 'mongoose';

@ApiTags('Services')
@Controller('services')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
@ApiHeader({
  name: 'X-Business-ID',
  description: 'Business ID',
  required: true,
})
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Post()
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({ summary: 'Create a new service' })
  @ApiResponse({ status: 201, type: ServiceResponseDto })
  create(
    @Body() createServiceDto: CreateServiceDto,
    @GetBusinessId() businessId: Types.ObjectId,
  ) {
    return this.servicesService.create(createServiceDto, businessId);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all categories with services in each category',
  })
  @ApiResponse({ status: 200, type: [ServicesByCategoryResponseDto] })
  findAll(@GetBusinessId() businessId: Types.ObjectId) {
    return this.servicesService.findAll(businessId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a service by ID' })
  @ApiResponse({ status: 200, type: ServiceResponseDto })
  @ApiResponse({ status: 404, description: 'Service not found' })
  findOne(
    @Param('id') id: string,
    @GetBusinessId() businessId: Types.ObjectId,
  ) {
    return this.servicesService.findOne(id, businessId);
  }

  @Patch(':id')
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({ summary: 'Update a service' })
  @ApiResponse({ status: 200, type: ServiceResponseDto })
  @ApiResponse({ status: 404, description: 'Service not found' })
  update(
    @Param('id') id: string,
    @Body() updateServiceDto: UpdateServiceDto,
    @GetBusinessId() businessId: Types.ObjectId,
  ) {
    return this.servicesService.update(id, updateServiceDto, businessId);
  }

  @Patch(':id/toggle')
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({ summary: 'Toggle service active status (enable/disable)' })
  @ApiResponse({ status: 200, type: ServiceResponseDto })
  @ApiResponse({ status: 404, description: 'Service not found' })
  toggle(@Param('id') id: string, @GetBusinessId() businessId: Types.ObjectId) {
    return this.servicesService.toggle(id, businessId);
  }

  @Delete(':id')
  @MemberRoles('admin', 'owner')
  @ApiOperation({ summary: 'Delete a service' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404, description: 'Service not found' })
  remove(@Param('id') id: string, @GetBusinessId() businessId: Types.ObjectId) {
    return this.servicesService.remove(id, businessId);
  }
}
