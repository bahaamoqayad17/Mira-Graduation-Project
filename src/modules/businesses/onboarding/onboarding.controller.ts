import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import { OnboardingService } from './onboarding.service';
import { OnboardingAISettingsDto } from './dto/onboarding-ai-settings.dto';
import { OnboardingStripeDto } from './dto/onboarding-stripe.dto';
import { OnboardingStripeStatusDto } from './dto/onboarding-stripe-status.dto';
import { OnboardingCalendarProviderDto } from './dto/onboarding-calendar-provider.dto';
import {
  SquareConnectRequestDto,
  SquareConnectResponseDto,
} from './dto/onboarding-square.dto';
import {
  OnboardingPlansResponseDto,
  OnboardingSubscriptionCheckoutDto,
  OnboardingSubscriptionCheckoutResponseDto,
} from './dto/onboarding-subscription.dto';
import {
  OnboardingAISettingsResponseDto,
  OnboardingStripeResponseDto,
  OnboardingStripeStatusResponseDto,
  OnboardingCalendarProviderResponseDto,
} from './dto/onboarding-response.dto';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { GetUser } from '../../../auth/decorators/get-user.decorator';
import { GetBusinessId } from '../decorators/get-business-id.decorator';
import type { UserDocument } from '../../users/schemas/user.schema';
import { Types } from 'mongoose';

@ApiTags('Business Onboarding')
@Controller('businesses/onboarding')
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Get('plans')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'List available SaaS plans',
    description:
      'Returns active plans configured in the system for selecting a subscription plan.',
  })
  @ApiResponse({
    status: 200,
    type: OnboardingPlansResponseDto,
    description: 'Plans listed successfully',
  })
  async getPlans(): Promise<OnboardingPlansResponseDto> {
    return this.onboardingService.getPublicPlans();
  }

  @Post('ai-settings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Business ID to identify the tenant/business',
    required: true,
    example: '507f1f77bcf86cd799439011',
  })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Step 2: Setup AI settings',
    description:
      'Configure AI settings for the business. Requires X-Business-ID header.',
  })
  @ApiResponse({
    status: 201,
    type: OnboardingAISettingsResponseDto,
    description: 'AI settings created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - missing X-Business-ID header',
  })
  @ApiResponse({ status: 404, description: 'Business not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - not business owner' })
  async completeAISettingsStep(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetUser() user: UserDocument,
    @Body() aiSettingsDto: OnboardingAISettingsDto,
  ): Promise<OnboardingAISettingsResponseDto> {
    return this.onboardingService.completeAISettingsStep(
      businessId,
      user,
      aiSettingsDto,
    );
  }

  @Post('stripe')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Business ID to identify the tenant/business',
    required: true,
    example: '507f1f77bcf86cd799439011',
  })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Step 3: Setup Stripe Connect',
    description:
      'Create Stripe Connect account for the business. Requires X-Business-ID header.',
  })
  @ApiResponse({
    status: 201,
    type: OnboardingStripeResponseDto,
    description: 'Stripe Connect account created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - missing X-Business-ID header or Stripe error',
  })
  @ApiResponse({ status: 404, description: 'Business not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - not business owner' })
  async completeStripeStep(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetUser() user: UserDocument,
    @Body() stripeDto: OnboardingStripeDto,
  ): Promise<OnboardingStripeResponseDto> {
    return this.onboardingService.completeStripeStep(
      businessId,
      user,
      stripeDto.return_link,
    );
  }

  @Post('stripe/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Business ID to identify the tenant/business',
    required: true,
    example: '507f1f77bcf86cd799439011',
  })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get Stripe Connect readiness status',
    description:
      'Returns Stripe Connect onboarding/readiness state for the business account. Optionally accepts return_link to generate a fresh onboarding link when incomplete.',
  })
  @ApiResponse({
    status: 200,
    type: OnboardingStripeStatusResponseDto,
    description: 'Stripe Connect status retrieved successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - missing X-Business-ID header or invalid URL',
  })
  @ApiResponse({ status: 404, description: 'Business not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - not business owner' })
  async getStripeStatus(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetUser() user: UserDocument,
    @Body() dto: OnboardingStripeStatusDto,
  ): Promise<OnboardingStripeStatusResponseDto> {
    return this.onboardingService.getStripeStatus(
      businessId,
      user,
      dto.return_link,
    );
  }

  @Post('subscription')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Business ID to identify the tenant/business',
    required: true,
    example: '507f1f77bcf86cd799439011',
  })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Start SaaS subscription payment checkout',
    description:
      'Creates a Stripe Checkout session for the selected plan payment. Requires X-Business-ID header.',
  })
  @ApiResponse({
    status: 201,
    type: OnboardingSubscriptionCheckoutResponseDto,
    description: 'Subscription checkout session created successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid plan or checkout setup failed',
  })
  @ApiResponse({ status: 404, description: 'Business or plan not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - not business owner' })
  async startSubscriptionCheckout(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetUser() user: UserDocument,
    @Body() dto: OnboardingSubscriptionCheckoutDto,
  ): Promise<OnboardingSubscriptionCheckoutResponseDto> {
    return this.onboardingService.startSubscriptionCheckout(
      businessId,
      user,
      dto,
    );
  }

  @Post('calendar-provider')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Business ID to identify the tenant/business',
    required: true,
    example: '507f1f77bcf86cd799439011',
  })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Step 4: Setup calendar provider',
    description:
      'Configure calendar provider for the business. Requires X-Business-ID header.',
  })
  @ApiResponse({
    status: 201,
    type: OnboardingCalendarProviderResponseDto,
    description: 'Calendar provider updated successfully',
  })
  @ApiResponse({
    status: 400,
    description:
      'Bad request - missing X-Business-ID header or invalid calendar provider',
  })
  @ApiResponse({ status: 404, description: 'Business not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - not business owner' })
  async completeCalendarProviderStep(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetUser() user: UserDocument,
    @Body() calendarProviderDto: OnboardingCalendarProviderDto,
  ): Promise<OnboardingCalendarProviderResponseDto> {
    return this.onboardingService.completeCalendarProviderStep(
      businessId,
      user,
      calendarProviderDto,
    );
  }

  @Post('square/connect')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'X-Business-ID',
    description: 'Business ID to identify the tenant/business',
    required: true,
    example: '507f1f77bcf86cd799439011',
  })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get Square OAuth authorization URL',
    description:
      'Returns the Square authorization URL for connecting a business to Square. The frontend should redirect the user to this URL. Requires X-Business-ID header and JWT.',
  })
  @ApiResponse({
    status: 200,
    type: SquareConnectResponseDto,
    description: 'Authorization URL returned successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request or Square OAuth not configured',
  })
  @ApiResponse({ status: 404, description: 'Business not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - not business owner' })
  async getSquareConnectUrl(
    @GetBusinessId() businessId: Types.ObjectId,
    @GetUser() user: UserDocument,
    @Body() body: SquareConnectRequestDto,
  ): Promise<SquareConnectResponseDto> {
    return this.onboardingService.getSquareConnectUrl(businessId, user, {
      success_url: body.success_url,
      error_url: body.error_url,
    });
  }
}
