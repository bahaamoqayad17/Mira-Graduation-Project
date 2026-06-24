import { Controller, Get, Query, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import * as express from 'express';
import { OnboardingService } from './onboarding/onboarding.service';

/**
 * Public controller for Square OAuth callback.
 * Square redirects the user here after authorization; no JWT required.
 */
@ApiTags('Square OAuth')
@Controller('integrations/square/oauth')
export class SquareOAuthCallbackController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Get('callback')
  @ApiOperation({
    summary: 'Square OAuth callback',
    description:
      'Called by Square after the user authorizes. Exchanges the code for tokens, saves them to the business, and redirects the user to the success or error URL from state. Do not call directly from the frontend—the user is redirected here by Square.',
  })
  @ApiQuery({
    name: 'code',
    required: false,
    description: 'Authorization code from Square',
  })
  @ApiQuery({
    name: 'state',
    required: false,
    description: 'State passed when starting the flow',
  })
  @ApiQuery({
    name: 'error',
    required: false,
    description: 'e.g. access_denied if user denied',
  })
  @ApiResponse({
    status: 302,
    description: 'Redirect to success_url or error_url',
  })
  async callback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
    @Res() res: express.Response,
  ): Promise<void> {
    const { redirectTo } =
      await this.onboardingService.handleSquareOAuthCallback(
        code,
        state,
        error,
      );

    res.redirect(302, redirectTo);
  }
}
