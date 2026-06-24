import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { AdminRoleGuard } from '../common/guards/admin-role.guard';
import { AdminBillingService } from './admin-billing.service';
import {
  AdminBillingInvoicesResponseDto,
  AdminBillingPaymentsQueryDto,
  AdminBillingPaymentDetailResponseDto,
  AdminBillingPaymentsResponseDto,
  AdminBillingPricingResponseDto,
  AdminBillingRetryResponseDto,
  AdminBillingSubscriptionsQueryDto,
  AdminBillingSubscriptionDetailResponseDto,
  AdminBillingSubscriptionsResponseDto,
  AdminBillingSubscriptionUpdateDto,
} from './dto';

@ApiTags('Admin Billing')
@Controller('admin/billing')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
@ApiBearerAuth()
export class AdminBillingController {
  constructor(private readonly adminBillingService: AdminBillingService) {}

  @Get('subscriptions')
  @ApiOperation({ summary: 'List subscriptions for billing operations' })
  @ApiResponse({ status: 200, type: AdminBillingSubscriptionsResponseDto })
  getSubscriptions(
    @Query() query: AdminBillingSubscriptionsQueryDto,
  ): Promise<AdminBillingSubscriptionsResponseDto> {
    return this.adminBillingService.getSubscriptions(query);
  }

  @Get('subscriptions/:subscriptionId')
  @ApiOperation({ summary: 'Get subscription billing detail' })
  @ApiResponse({ status: 200, type: AdminBillingSubscriptionDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Subscription not found' })
  getSubscription(
    @Param('subscriptionId') subscriptionId: string,
  ): Promise<AdminBillingSubscriptionDetailResponseDto> {
    return this.adminBillingService.getSubscription(subscriptionId);
  }

  @Patch('subscriptions/:subscriptionId')
  @ApiOperation({ summary: 'Update billing-facing subscription fields' })
  @ApiResponse({ status: 200, type: AdminBillingSubscriptionDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Subscription not found' })
  updateSubscription(
    @Param('subscriptionId') subscriptionId: string,
    @Body() body: AdminBillingSubscriptionUpdateDto,
    @Req() req: any,
  ): Promise<AdminBillingSubscriptionDetailResponseDto> {
    return this.adminBillingService.updateSubscription(
      subscriptionId,
      body,
      req?.user?._id,
    );
  }

  @Get('payments')
  @ApiOperation({ summary: 'List payments for billing operations' })
  @ApiResponse({ status: 200, type: AdminBillingPaymentsResponseDto })
  getPayments(
    @Query() query: AdminBillingPaymentsQueryDto,
  ): Promise<AdminBillingPaymentsResponseDto> {
    return this.adminBillingService.getPayments(query);
  }

  @Get('payments/:paymentId')
  @ApiOperation({ summary: 'Get payment detail' })
  @ApiResponse({ status: 200, type: AdminBillingPaymentDetailResponseDto })
  @ApiNotFoundResponse({ description: 'Payment not found' })
  getPayment(
    @Param('paymentId') paymentId: string,
  ): Promise<AdminBillingPaymentDetailResponseDto> {
    return this.adminBillingService.getPayment(paymentId);
  }

  @Get('failed-payments')
  @ApiOperation({ summary: 'List failed payments with retry visibility' })
  @ApiResponse({ status: 200, type: AdminBillingPaymentsResponseDto })
  getFailedPayments(
    @Query() query: AdminBillingPaymentsQueryDto,
  ): Promise<AdminBillingPaymentsResponseDto> {
    return this.adminBillingService.getFailedPayments(query);
  }

  @Post('payments/:paymentId/retry')
  @ApiOperation({ summary: 'Retry a failed payment when the billing provider supports it' })
  @ApiResponse({ status: 200, type: AdminBillingRetryResponseDto })
  retryPayment(
    @Param('paymentId') paymentId: string,
    @Req() req: any,
  ): Promise<AdminBillingRetryResponseDto> {
    return this.adminBillingService.retryPayment(paymentId, req?.user?._id);
  }

  @Get('invoices')
  @ApiOperation({ summary: 'List derived invoice snapshots for subscriptions' })
  @ApiResponse({ status: 200, type: AdminBillingInvoicesResponseDto })
  getInvoices(
    @Query() query: AdminBillingSubscriptionsQueryDto,
  ): Promise<AdminBillingInvoicesResponseDto> {
    return this.adminBillingService.getInvoices(query);
  }

  @Get('pricing')
  @ApiOperation({ summary: 'Get the static Lucien billing model' })
  @ApiResponse({ status: 200, type: AdminBillingPricingResponseDto })
  getPricing(): Promise<AdminBillingPricingResponseDto> {
    return this.adminBillingService.getPricing();
  }
}
