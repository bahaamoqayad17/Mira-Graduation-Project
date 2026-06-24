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
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { PaymentResponseDto } from './dto/payment-response.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { MemberRolesGuard } from '../../auth/guards/member-roles.guard';
import { MemberRoles } from '../../auth/decorators/member-roles.decorator';
import { GetBusinessId } from '../businesses/decorators/get-business-id.decorator';
import { Types } from 'mongoose';

@ApiTags('Payments')
@Controller('payments')
@UseGuards(JwtAuthGuard, MemberRolesGuard)
@ApiBearerAuth()
@ApiHeader({
  name: 'X-Business-ID',
  description: 'Business ID',
  required: true,
})
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({ summary: 'Create a new payment' })
  @ApiResponse({ status: 201, type: PaymentResponseDto })
  create(
    @Body() createPaymentDto: CreatePaymentDto,
    @GetBusinessId() businessId: Types.ObjectId,
  ) {
    return this.paymentsService.create(createPaymentDto, businessId);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all payments and payouts',
    description: 'Returns all payments and payouts for the business',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns object with payments and payouts arrays',
  })
  findAll(@GetBusinessId() businessId: Types.ObjectId) {
    return this.paymentsService.findAll(businessId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a payment by ID' })
  @ApiResponse({ status: 200, type: PaymentResponseDto })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  findOne(
    @Param('id') id: string,
    @GetBusinessId() businessId: Types.ObjectId,
  ) {
    return this.paymentsService.findOne(id, businessId);
  }

  @Patch(':id')
  @MemberRoles('admin', 'owner', 'manager')
  @ApiOperation({ summary: 'Update a payment' })
  @ApiResponse({ status: 200, type: PaymentResponseDto })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  update(
    @Param('id') id: string,
    @Body() updatePaymentDto: UpdatePaymentDto,
    @GetBusinessId() businessId: Types.ObjectId,
  ) {
    return this.paymentsService.update(id, updatePaymentDto, businessId);
  }

  @Delete(':id')
  @MemberRoles('admin', 'owner')
  @ApiOperation({ summary: 'Delete a payment' })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  remove(@Param('id') id: string, @GetBusinessId() businessId: Types.ObjectId) {
    return this.paymentsService.remove(id, businessId);
  }
}
