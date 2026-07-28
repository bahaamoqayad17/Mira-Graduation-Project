import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { GetUser } from '../../../auth/decorators/get-user.decorator';
import type { UserDocument } from '../../users/schemas/user.schema';
import {
  SetupMiraActivateDto,
  SetupMiraActivateResponseDto,
  SetupMiraBillingSetupIntentDto,
  SetupMiraBillingSetupIntentResponseDto,
  SetupMiraBusinessDto,
  SetupMiraBusinessResponseDto,
  SetupMiraRegisterUserDto,
  SetupMiraStatusResponseDto,
  SetupMiraUserResponseDto,
} from './dto/setup-mira.dto';
import { SetupMiraOnboardingService } from './setup-mira.service';

@ApiTags('Onboarding - Set Up MIRA')
@Controller('onboarding/setup-mira')
export class SetupMiraOnboardingController {
  constructor(
    private readonly setupMiraOnboardingService: SetupMiraOnboardingService,
  ) {}

  @Post('user')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create the Set Up MIRA account user',
    description:
      'Creates the owner account for the onboarding flow and returns an authenticated session token.',
  })
  @ApiResponse({ status: 201, type: SetupMiraUserResponseDto })
  async createUser(
    @Body() dto: SetupMiraRegisterUserDto,
  ): Promise<SetupMiraUserResponseDto> {
    return this.setupMiraOnboardingService.createUser(dto);
  }

  @Post('business')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create the Set Up MIRA business',
    description:
      'Creates the business, seeds default business hours, creates the owner membership, and creates default AI settings in one onboarding step.',
  })
  @ApiResponse({ status: 201, type: SetupMiraBusinessResponseDto })
  async createBusiness(
    @GetUser() user: UserDocument,
    @Body() dto: SetupMiraBusinessDto,
  ): Promise<SetupMiraBusinessResponseDto> {
    return this.setupMiraOnboardingService.createBusiness(user, dto);
  }

  @Post('billing/setup-intent')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a Stripe SetupIntent for Set Up MIRA',
    description:
      'Creates or reuses the Stripe customer and returns a client secret for saving the card.',
  })
  @ApiResponse({
    status: 201,
    type: SetupMiraBillingSetupIntentResponseDto,
  })
  async createBillingSetupIntent(
    @GetUser() user: UserDocument,
    @Body() dto: SetupMiraBillingSetupIntentDto,
  ): Promise<SetupMiraBillingSetupIntentResponseDto> {
    return this.setupMiraOnboardingService.createBillingSetupIntent(user, dto);
  }

  @Post('activate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Activate Set Up MIRA',
    description:
      'Verifies the saved payment method, creates the local MIRA billing subscription record, and activates the business.',
  })
  @ApiResponse({ status: 201, type: SetupMiraActivateResponseDto })
  async activate(
    @GetUser() user: UserDocument,
    @Body() dto: SetupMiraActivateDto,
  ): Promise<SetupMiraActivateResponseDto> {
    return this.setupMiraOnboardingService.activate(user, dto);
  }

  @Get('status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get Set Up MIRA setup status',
    description:
      'Returns the current onboarding readiness, billing status, Twilio status, and live booking checklist for the authenticated user.',
  })
  @ApiResponse({ status: 200, type: SetupMiraStatusResponseDto })
  async getStatus(
    @GetUser() user: UserDocument,
    @Query('businessId') businessId?: string,
  ): Promise<SetupMiraStatusResponseDto> {
    return this.setupMiraOnboardingService.getStatus(user, businessId);
  }
}
