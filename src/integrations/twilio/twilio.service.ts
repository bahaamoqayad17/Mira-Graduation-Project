import { Injectable, BadRequestException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BaseIntegrationService } from '../common/base-integration.service';
import twilio from 'twilio';

@Injectable()
export class TwilioService
  extends BaseIntegrationService
  implements OnModuleInit
{
  private twilioClient: twilio.Twilio;
  private accountSid: string;
  private authToken: string;
  private messagingServiceSid?: string;
  private isEnabled: boolean;
  private isInitialized: boolean = false;
  private initializationPromise: Promise<void> | null = null;

  private readonly smsWebhookUrl = process.env.TWILIO_SMS_WEBHOOK_URL?.trim();
  private readonly statusWebhookUrl =
    process.env.TWILIO_STATUS_WEBHOOK_URL?.trim() ||
    process.env.TWILIO_SMS_WEBHOOK_URL?.trim();
  private readonly voiceWebhookUrl =
    process.env.TWILIO_VOICE_WEBHOOK_URL?.trim();

  constructor(configService: ConfigService) {
    super(configService, 'Twilio');
    // Do NOT initialize here - wait for onModuleInit
  }

  async onModuleInit(): Promise<void> {
    await this.initialize();
  }

  async initialize(): Promise<void> {
    // Idempotent initialization - only initialize once
    if (this.isInitialized) {
      return;
    }

    // If initialization is in progress, wait for it
    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    // Start initialization and store the promise
    this.initializationPromise = this._doInitialize();

    try {
      await this.initializationPromise;
      this.isInitialized = true;
    } catch (error) {
      // Reset promise on failure so it can be retried
      this.initializationPromise = null;
      throw error;
    }
  }

  private async _doInitialize(): Promise<void> {
    const config = this.configService.get<{
      accountSid: string;
      authToken: string;
      messagingServiceSid?: string;
      enabled: boolean;
    }>('integrations.twilio');

    if (!config) {
      this.logInfo('Twilio integration not configured');
      return;
    }

    this.isEnabled = config.enabled === true;
    // Trim whitespace from credentials (common issue)
    this.accountSid = config.accountSid?.trim();
    this.authToken = config.authToken?.trim();
    this.messagingServiceSid = config.messagingServiceSid?.trim();

    if (!this.isEnabled) {
      this.logInfo('Twilio integration is disabled');
      return;
    }

    if (!this.accountSid || !this.authToken) {
      this.logError(
        'Twilio credentials are missing',
        new Error('Missing credentials'),
      );
      this.logInfo(
        `Account SID present: ${!!this.accountSid}, Auth Token present: ${!!this.authToken}`,
      );
      throw new Error('Twilio Account SID and Auth Token are required');
    }

    // Validate credentials format (Account SID should start with 'AC')
    if (!this.accountSid.startsWith('AC') || this.accountSid.length < 34) {
      this.logError(
        'Invalid Twilio Account SID format',
        new Error('Account SID must start with AC and be 34 characters'),
      );
      throw new Error('Invalid Twilio Account SID format');
    }

    try {
      this.twilioClient = twilio(this.accountSid, this.authToken);
      // Test the credentials by fetching account info
      // Use account.fetch() (singular) NOT accounts(this.accountSid).fetch() for main account validation
      const account = await this.twilioClient.api.account.fetch();
      this.logInfo(
        `Twilio integration initialized successfully for account: ${account.friendlyName}`,
      );
    } catch (error: unknown) {
      let errorMessage = 'Unknown error';
      let errorCode = '';
      let errorDetails = '';

      if (error && typeof error === 'object' && 'message' in error) {
        errorMessage = String(error.message);
      }

      // Try to extract more details from Twilio error
      if (error && typeof error === 'object') {
        // Twilio errors often have a 'code' property
        if ('code' in error) {
          errorCode = String(error.code);
        }
        if ('moreInfo' in error) {
          errorDetails = String(error.moreInfo);
        }
        if ('status' in error) {
          errorDetails += ` Status: ${String(error.status)}`;
        }
      }

      this.logError(
        `Failed to initialize Twilio client: ${errorMessage}${errorCode ? ` (Code: ${errorCode})` : ''}${errorDetails ? ` - ${errorDetails}` : ''}`,
        error,
      );

      // Log the actual credentials format for debugging (masked)
      this.logInfo(
        `Account SID format: ${this.accountSid?.substring(0, 2)}...${this.accountSid?.substring(this.accountSid.length - 4)} (length: ${this.accountSid?.length})`,
      );

      // Don't throw here - let it fail gracefully when trying to use it
      this.logInfo(
        'Twilio client initialization failed, but service will continue',
      );
    }
  }

  async healthCheck(): Promise<boolean> {
    if (!this.isEnabled || !this.twilioClient) {
      return false;
    }

    try {
      // Test connection by fetching account info
      // Use account.fetch() (singular) NOT accounts(this.accountSid).fetch() for main account validation
      await this.twilioClient.api.account.fetch();
      return true;
    } catch (error) {
      this.logError('Twilio health check failed', error);
      return false;
    }
  }

  getDefaultMessagingServiceSid(): string | undefined {
    return this.messagingServiceSid?.trim() || undefined;
  }

  async provisionBusinessNumber(params: {
    friendlyName: string;
    countryCode?: string;
    areaCode?: string;
    smsWebhookUrl?: string;
    statusWebhookUrl?: string;
    voiceWebhookUrl?: string;
    messagingServiceSid?: string;
  }): Promise<{
    phoneNumber: string;
    phoneNumberSid: string;
    messagingServiceSid?: string;
    senderPoolAssociationSid?: string;
  }> {
    if (!this.isEnabled) {
      throw new BadRequestException('Twilio integration is not enabled');
    }

    if (!this.twilioClient) {
      await this.initialize();
      if (!this.twilioClient) {
        throw new BadRequestException(
          'Twilio integration failed to initialize',
        );
      }
    }

    const countryCode = (params.countryCode || 'US').trim().toUpperCase();
    const effectiveAreaCode = params.areaCode?.trim() || undefined;
    const areaCodeNumber = effectiveAreaCode
      ? Number.parseInt(effectiveAreaCode, 10)
      : undefined;
    const effectiveMessagingServiceSid =
      params.messagingServiceSid?.trim() ||
      this.getDefaultMessagingServiceSid() ||
      undefined;

    try {
      const selectedPhoneNumber = await this.findAvailableLocalPhoneNumber({
        countryCode,
        areaCode: Number.isFinite(areaCodeNumber) ? areaCodeNumber : undefined,
      });

      const incomingPhoneNumber =
        await this.twilioClient.incomingPhoneNumbers.create({
          phoneNumber: selectedPhoneNumber,
          friendlyName: params.friendlyName,
          smsUrl: params.smsWebhookUrl?.trim() || this.smsWebhookUrl,
          smsMethod: 'POST',
          statusCallback:
            params.statusWebhookUrl?.trim() || this.statusWebhookUrl,
          statusCallbackMethod: 'POST',
          voiceUrl: params.voiceWebhookUrl?.trim() || this.voiceWebhookUrl,
          voiceMethod: 'POST',
        });

      let senderPoolAssociationSid: string | undefined;
      if (effectiveMessagingServiceSid) {
        const senderPoolAssociation = await this.twilioClient.messaging.v1
          .services(effectiveMessagingServiceSid)
          .phoneNumbers.create({
            phoneNumberSid: incomingPhoneNumber.sid,
          });
        senderPoolAssociationSid = senderPoolAssociation.sid;
      }

      return {
        phoneNumber: incomingPhoneNumber.phoneNumber,
        phoneNumberSid: incomingPhoneNumber.sid,
        messagingServiceSid: effectiveMessagingServiceSid,
        senderPoolAssociationSid,
      };
    } catch (error: unknown) {
      const errorMessage = this.describeTwilioError(error);
      this.logError(
        `Failed to provision Twilio business number: ${errorMessage}`,
        error,
      );
      throw new BadRequestException(
        `Failed to provision Twilio business number: ${errorMessage}`,
      );
    }
  }

  async sendSmsViaMainAccount(
    from: string,
    to: string,
    body: string,
    messagingServiceSid?: string,
  ): Promise<{ sid?: string; status?: string; cost?: number }> {
    if (!this.isEnabled) {
      throw new BadRequestException('Twilio integration is not enabled');
    }

    if (!this.twilioClient) {
      await this.initialize();
      if (!this.twilioClient) {
        throw new BadRequestException(
          'Twilio integration failed to initialize',
        );
      }
    }

    try {
      const effectiveFrom = from?.trim() || '';
      const effectiveMessagingServiceSid = messagingServiceSid?.trim();
      const payload: {
        from?: string;
        to: string;
        body: string;
        messagingServiceSid?: string;
        statusCallback?: string;
      } = {
        to,
        body,
      };

      if (effectiveMessagingServiceSid) {
        payload.messagingServiceSid = effectiveMessagingServiceSid;
      } else {
        payload.from = effectiveFrom;
      }

      if (this.statusWebhookUrl) {
        payload.statusCallback = this.statusWebhookUrl;
      }

      const message = await this.twilioClient.messages.create(payload);
      return {
        sid: message.sid,
        status: message.status,
        cost: this.parseTwilioPrice(message.price),
      };
    } catch (error: unknown) {
      const errorMessage = this.describeTwilioError(error);
      this.logError(
        `Failed to send SMS via main account from ${from} to ${to}: ${errorMessage}`,
        error,
      );
      throw new BadRequestException(
        `Failed to send SMS via main account: ${errorMessage}`,
      );
    }
  }

  async fetchMessageViaMainAccount(
    messageSid: string,
  ): Promise<{
    sid: string;
    status?: string;
    errorCode?: number | null;
    errorMessage?: string | null;
    cost?: number;
  }> {
    if (!this.isEnabled) {
      throw new BadRequestException('Twilio integration is not enabled');
    }

    if (!this.twilioClient) {
      await this.initialize();
      if (!this.twilioClient) {
        throw new BadRequestException(
          'Twilio integration failed to initialize',
        );
      }
    }

    try {
      const message = await this.twilioClient.messages(messageSid).fetch();
      this.emitConsoleLog('log', '[TwilioService] SMS status fetch success', {
        messageSid,
        status: message.status,
        errorCode: message.errorCode,
        errorMessage: message.errorMessage,
      });
      return {
        sid: message.sid,
        status: message.status,
        errorCode: message.errorCode,
        errorMessage: message.errorMessage,
        cost: this.parseTwilioPrice(message.price),
      };
    } catch (error: unknown) {
      const errorMessage = this.describeTwilioError(error);
      this.logError(
        `Failed to fetch SMS status via main account sid=${messageSid}: ${errorMessage}`,
        error,
      );
      this.emitConsoleLog('error', '[TwilioService] SMS status fetch failed', {
        messageSid,
        errorMessage,
        error: this.serializeError(error),
      });
      throw new BadRequestException(
        `Failed to fetch SMS status: ${errorMessage}`,
      );
    }
  }

  /**
   * Verify Twilio webhook signature
   */
  verifyWebhookSignature(
    authToken: string,
    signature: string,
    url: string,
    params: Record<string, any>,
  ): boolean {
    try {
      if (!authToken || !signature || !url) {
        return false;
      }

      return twilio.validateRequest(
        authToken.trim(),
        signature.trim(),
        url,
        params,
      );
    } catch (error) {
      this.logError('Webhook signature verification failed', error);
      return false;
    }
  }

  private describeTwilioError(error: unknown): string {
    if (error instanceof Error) {
      const twilioError = error as Error & {
        code?: number | string;
        status?: number | string;
        moreInfo?: string;
      };
      const detailParts = [
        twilioError.code !== undefined
          ? `code=${String(twilioError.code)}`
          : undefined,
        twilioError.status !== undefined
          ? `status=${String(twilioError.status)}`
          : undefined,
        twilioError.moreInfo ? `moreInfo=${twilioError.moreInfo}` : undefined,
      ].filter(Boolean);

      return detailParts.length > 0
        ? `${error.message} (${detailParts.join(', ')})`
        : error.message;
    }

    if (typeof error === 'string') {
      return error;
    }

    if (error && typeof error === 'object') {
      const maybeError = error as {
        message?: unknown;
        code?: unknown;
        status?: unknown;
        moreInfo?: unknown;
      };
      const parts = [
        typeof maybeError.message === 'string' ? maybeError.message : undefined,
        maybeError.code !== undefined
          ? `code=${String(maybeError.code)}`
          : undefined,
        maybeError.status !== undefined
          ? `status=${String(maybeError.status)}`
          : undefined,
        typeof maybeError.moreInfo === 'string'
          ? `moreInfo=${maybeError.moreInfo}`
          : undefined,
      ].filter(Boolean);
      if (parts.length > 0) {
        return parts.join(' ');
      }
    }

    return 'Unknown error';
  }

  private emitConsoleLog(
    level: 'log' | 'warn' | 'error',
    message: string,
    details?: Record<string, unknown>,
  ): void {
    const payload = details ? [message, details] : [message];
    if (level === 'error') {
      console.error(...payload);
      return;
    }
    if (level === 'warn') {
      console.warn(...payload);
      return;
    }
    console.log(...payload);
  }

  private serializeError(error: unknown): Record<string, unknown> | string {
    if (error instanceof Error) {
      const typedError = error as Error & {
        code?: number | string;
        status?: number | string;
        moreInfo?: string;
      };
      return {
        name: error.name,
        message: error.message,
        stack: error.stack,
        code: typedError.code,
        status: typedError.status,
        moreInfo: typedError.moreInfo,
      };
    }

    if (typeof error === 'string') {
      return error;
    }

    if (error && typeof error === 'object') {
      const maybeError = error as {
        name?: unknown;
        message?: unknown;
        code?: unknown;
        status?: unknown;
        moreInfo?: unknown;
        stack?: unknown;
      };
      return {
        name:
          typeof maybeError.name === 'string'
            ? maybeError.name
            : 'UnknownError',
        message:
          typeof maybeError.message === 'string'
            ? maybeError.message
            : undefined,
        code: maybeError.code,
        status: maybeError.status,
        moreInfo:
          typeof maybeError.moreInfo === 'string'
            ? maybeError.moreInfo
            : undefined,
        stack:
          typeof maybeError.stack === 'string' ? maybeError.stack : undefined,
      };
    }

    return String(error);
  }

  private maskPhoneValue(value?: string): string | undefined {
    if (!value) {
      return value;
    }

    const digits = value.replace(/\D/g, '');
    if (digits.length <= 4) {
      return value;
    }

    return `***${digits}`;
  }

  private maskSecret(value?: string): string | undefined {
    if (!value) {
      return value;
    }

    if (value.length <= 8) {
      return value;
    }

    return `${value.slice(0, 4)}...${value.slice(-4)}`;
  }

  private parseTwilioPrice(value: unknown): number | undefined {
    if (typeof value !== 'number' && typeof value !== 'string') {
      return undefined;
    }

    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      return undefined;
    }

    return Math.round((Math.abs(parsed) + Number.EPSILON) * 1000000) / 1000000;
  }

  private async findAvailableLocalPhoneNumber(params: {
    countryCode: string;
    areaCode?: number;
  }): Promise<string> {
    const preferredResults = await this.twilioClient
      .availablePhoneNumbers(params.countryCode)
      .local.list({
        areaCode: params.areaCode,
        smsEnabled: true,
        voiceEnabled: true,
        limit: 1,
      });

    if (preferredResults[0]?.phoneNumber) {
      return preferredResults[0].phoneNumber;
    }

    if (params.areaCode) {
      const fallbackResults = await this.twilioClient
        .availablePhoneNumbers(params.countryCode)
        .local.list({
          smsEnabled: true,
          voiceEnabled: true,
          limit: 1,
        });

      if (fallbackResults[0]?.phoneNumber) {
        return fallbackResults[0].phoneNumber;
      }
    }

    throw new Error(
      params.areaCode
        ? `No Twilio SMS/voice local number is available for area code ${params.areaCode}`
        : `No Twilio SMS/voice local number is available for country ${params.countryCode}`,
    );
  }
}
