import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CustomerResponseDto } from './dto/customer-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from '../businesses/decorators/get-business-id.decorator';
import { Types } from 'mongoose';

@ApiTags('Customers')
@Controller('customers')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
@ApiHeader({
  name: 'X-Business-ID',
  description: 'Business ID',
  required: true,
})
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'Create a new customer' })
  @ApiResponse({ status: 201, type: CustomerResponseDto })
  create(
    @Body() createCustomerDto: CreateCustomerDto,
    @GetBusinessId() businessId: Types.ObjectId,
  ) {
    return this.customersService.create(createCustomerDto, businessId);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all customers with booking statistics',
  })
  @ApiResponse({ status: 200, type: [CustomerResponseDto] })
  findAll(
    @GetBusinessId() businessId: Types.ObjectId,
    @Query('limit') limit?: string,
  ) {
    return this.customersService.findAll(businessId, parseInt(limit || '-1'));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a customer by ID with booking statistics' })
  @ApiResponse({ status: 200, type: CustomerResponseDto })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  findOne(
    @Param('id') id: string,
    @GetBusinessId() businessId: Types.ObjectId,
  ) {
    return this.customersService.findOne(id, businessId);
  }

  @Patch(':id')
  @MemberRoles('admin', 'owner', 'manager', 'staff')
  @ApiOperation({ summary: 'Update a customer' })
  @ApiResponse({ status: 200, type: CustomerResponseDto })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
    @GetBusinessId() businessId: Types.ObjectId,
  ) {
    return this.customersService.update(id, updateCustomerDto, businessId);
  }

  @Delete(':id')
  @MemberRoles('admin', 'owner')
  @ApiOperation({ summary: 'Delete a customer' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  remove(@Param('id') id: string, @GetBusinessId() businessId: Types.ObjectId) {
    return this.customersService.remove(id, businessId);
  }
}
