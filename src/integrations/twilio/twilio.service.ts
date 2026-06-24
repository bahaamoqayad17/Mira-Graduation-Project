import { Injectable, BadRequestException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BaseIntegrationService } from '../common/base-integration.service';
import twilio from 'twilio';
import {
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js';
import { CreateSubAccountDto } from './dto/create-sub-account.dto';
import { TwilioSubAccount } from './interfaces/twilio-config.interface';

export interface TwilioBusinessOnboardingSetupDto {
  businessName: string;
  ownerName: string;
  mobileNumber: string;
  fallbackToSimilar?: boolean;
}

export interface TwilioBusinessOnboardingSetupResult {
  accountSid: string;
  authToken: string;
  twilioMobileNumber: string;
  messagingServiceSid: string;
}

@Injectable()
export class TwilioService
  extends BaseIntegrationService
  implements OnModuleInit
{
  private twilioClient: twilio.Twilio;
  private accountSid: string;
  private authToken: string;
  private isEnabled: boolean;
  private isInitialized: boolean = false;
  private initializationPromise: Promise<void> | null = null;

  private readonly smsWebhookUrl = process.env.TWILIO_SMS_WEBHOOK_URL?.trim();
  private readonly statusWebhookUrl =
    process.env.TWILIO_STATUS_WEBHOOK_URL?.trim() ||
    process.env.TWILIO_SMS_WEBHOOK_URL?.trim();
  private readonly voiceWebhookUrl =
    process.env.TWILIO_VOICE_WEBHOOK_URL?.trim();
  private readonly defaultPhoneCountry?: string;

  constructor(configService: ConfigService) {
    super(configService, 'Twilio');
    this.defaultPhoneCountry = configService
      .get<string>('TWILIO_DEFAULT_COUNTRY')
      ?.trim()
      .toUpperCase();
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

  /**
   * Create a Twilio sub-account for a business
   * @param createSubAccountDto - Sub-account creation data
   * @returns Created sub-account information
   */
  async createSubAccount(
    createSubAccountDto: CreateSubAccountDto,
  ): Promise<TwilioSubAccount> {
    if (!this.isEnabled) {
      throw new BadRequestException('Twilio integration is not enabled');
    }

    // Ensure client is initialized (should already be initialized via onModuleInit)
    if (!this.twilioClient) {
      // If not initialized, try to initialize now (shouldn't happen in normal flow)
      await this.initialize();
      if (!this.twilioClient) {
        throw new BadRequestException(
          'Twilio integration failed to initialize. Please check your credentials (TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN) in your environment variables.',
        );
      }
    }

    try {
      this.logInfo(
        `Creating Twilio sub-account: ${createSubAccountDto.friendlyName}`,
      );

      const account = await this.twilioClient.api.v2010.accounts.create({
        friendlyName: createSubAccountDto.friendlyName,
      });

      this.logInfo(`Twilio sub-account created successfully: ${account.sid}`);

      const subAccountInfo = {
        accountSid: account.sid,
        friendlyName: account.friendlyName,
        authToken: account.authToken || '',
        status: account.status,
        dateCreated: account.dateCreated?.toISOString() || '',
        dateUpdated: account.dateUpdated?.toISOString() || '',
      };

      // Log auth token (first 4 and last 4 chars) for debugging
      if (subAccountInfo.authToken) {
        this.logInfo(
          `Sub-account auth token: ${subAccountInfo.authToken.substring(0, 4)}...${subAccountInfo.authToken.substring(subAccountInfo.authToken.length - 4)}`,
        );
      }

      return subAccountInfo;
    } catch (error: unknown) {
      this.logError('Failed to create Twilio sub-account', error);

      // Provide more helpful error messages
      let errorMessage = 'Unknown error';
      let errorCode = '';
      let errorDetails = '';

      if (error && typeof error === 'object') {
        if ('message' in error) {
          errorMessage = String(error.message);
        }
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

      // Check for specific Twilio error codes
      if (
        errorMessage.includes('Authenticate') ||
        errorCode === '20003' ||
        errorMessage.includes('20003')
      ) {
        errorMessage =
          'Twilio authentication failed. Please verify your TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN are correct in your environment variables.';
        if (errorDetails) {
          errorMessage += ` Details: ${errorDetails}`;
        }
      } else if (errorCode === '20001' || errorMessage.includes('20001')) {
        errorMessage =
          'Twilio account not found. Please verify your TWILIO_ACCOUNT_SID is correct.';
      }

      throw new BadRequestException(
        `Failed to create Twilio sub-account: ${errorMessage}${errorCode ? ` (Code: ${errorCode})` : ''}`,
      );
    }
  }

  /**
   * Get Twilio client instance for a sub-account
   * @param subAccountSid - Sub-account SID
   * @param subAccountAuthToken - Sub-account auth token
   * @returns Twilio client instance for the sub-account
   */
  getSubAccountClient(
    subAccountSid: string,
    subAccountAuthToken: string,
  ): twilio.Twilio {
    return twilio(subAccountSid, subAccountAuthToken);
  }

  /**
   * Purchase a phone number for a business sub-account
   * @param subAccountSid - Sub-account SID
   * @param subAccountAuthToken - Sub-account auth token
   * @param phoneNumber - Phone number in E.164 format to purchase (optional)
   * @param areaCode - Area code to search for available numbers (optional)
   * @param countryCode - Country code to search (default: 'US')
   * @returns Purchased phone number information
   */
  async purchasePhoneNumber(
    subAccountSid: string,
    subAccountAuthToken: string,
    phoneNumber?: string,
    areaCode?: string,
    countryCode: string = 'US',
    friendlyName?: string,
  ): Promise<{
    sid: string;
    phoneNumber: string;
    friendlyName: string;
    capabilities: { sms: boolean; voice: boolean };
  }> {
    if (!this.isEnabled) {
      throw new BadRequestException('Twilio integration is not enabled');
    }

    const subAccountClient = this.getSubAccountClient(
      subAccountSid,
      subAccountAuthToken,
    );

    try {
      let incomingPhoneNumber;

      if (phoneNumber) {
        // Purchase specific phone number
        this.logInfo(`Purchasing phone number: ${phoneNumber}`);
        incomingPhoneNumber =
          await subAccountClient.incomingPhoneNumbers.create({
            phoneNumber: phoneNumber,
            ...(friendlyName ? { friendlyName } : {}),
          });
      } else {
        // Search for available numbers
        this.logInfo(
          `Searching for available numbers in ${countryCode}${areaCode ? ` area code ${areaCode}` : ''}`,
        );
        const availableNumbers = await subAccountClient
          .availablePhoneNumbers(countryCode)
          .local.list({
            areaCode: areaCode ? parseInt(areaCode) : undefined,
            smsEnabled: true,
            limit: 1,
          });

        if (!availableNumbers || availableNumbers.length === 0) {
          throw new BadRequestException(
            'No available phone numbers found for the specified criteria',
          );
        }

        // Purchase the first available number
        const numberToPurchase = availableNumbers[0].phoneNumber;
        this.logInfo(`Purchasing phone number: ${numberToPurchase}`);
        incomingPhoneNumber =
          await subAccountClient.incomingPhoneNumbers.create({
            phoneNumber: numberToPurchase,
            ...(friendlyName ? { friendlyName } : {}),
          });
      }

      this.logInfo(
        `Phone number purchased successfully: ${incomingPhoneNumber.phoneNumber} (SID: ${incomingPhoneNumber.sid})`,
      );

      return {
        sid: incomingPhoneNumber.sid,
        phoneNumber: incomingPhoneNumber.phoneNumber,
        friendlyName: incomingPhoneNumber.friendlyName || '',
        capabilities: {
          sms: incomingPhoneNumber.capabilities?.sms || false,
          voice: incomingPhoneNumber.capabilities?.voice || false,
        },
      };
    } catch (error: unknown) {
      this.logError('Failed to purchase phone number', error);
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      throw new BadRequestException(
        `Failed to purchase phone number: ${errorMessage}`,
      );
    }
  }

  private parseMobileNumber(mobileNumber: string): {
    e164: string;
    countryCode: string;
    digits: string;
  } {
    const parsed = parsePhoneNumberFromString(
      mobileNumber,
      this.defaultPhoneCountry as CountryCode | undefined,
    );

    if (!parsed || !parsed.isValid()) {
      throw new BadRequestException(
        'Invalid mobile number. Provide a valid E.164 number (example: +15551234567).',
      );
    }

    if (!parsed.country) {
      throw new BadRequestException(
        'Could not determine country from mobile number. Use E.164 format with country code.',
      );
    }

    return {
      e164: parsed.number,
      countryCode: parsed.country,
      digits: parsed.number.replace(/\D/g, ''),
    };
  }

  private getFallbackAreaCode(
    phoneNumberE164: string,
    countryCode: string,
  ): string | undefined {
    if (countryCode !== 'US') {
      return undefined;
    }

    const digits = phoneNumberE164.replace(/\D/g, '');
    if (digits.length === 10) {
      return digits.slice(0, 3);
    }
    if (digits.length === 11 && digits.startsWith('1')) {
      return digits.slice(1, 4);
    }

    return undefined;
  }

  private async configureIncomingPhoneNumberWebhooks(
    subAccountSid: string,
    subAccountAuthToken: string,
    phoneNumberSid: string,
  ): Promise<void> {
    const subAccountClient = this.getSubAccountClient(
      subAccountSid,
      subAccountAuthToken,
    );

    const updatePayload: {
      voiceUrl?: string;
      voiceMethod?: 'POST';
    } = {
      ...(this.voiceWebhookUrl
        ? {
            voiceUrl: this.voiceWebhookUrl,
            voiceMethod: 'POST',
          }
        : {}),
    };

    if (!updatePayload.voiceUrl) {
      return;
    }

    await subAccountClient
      .incomingPhoneNumbers(phoneNumberSid)
      .update(updatePayload);
  }

  private async createMessagingService(
    subAccountSid: string,
    subAccountAuthToken: string,
    friendlyName: string,
  ): Promise<{ sid: string }> {
    const subAccountClient = this.getSubAccountClient(
      subAccountSid,
      subAccountAuthToken,
    );
    const service = await subAccountClient.messaging.v1.services.create({
      friendlyName,
    });
    return { sid: service.sid };
  }

  private async attachPhoneNumberToMessagingService(
    subAccountSid: string,
    subAccountAuthToken: string,
    messagingServiceSid: string,
    phoneNumberSid: string,
  ): Promise<void> {
    const subAccountClient = this.getSubAccountClient(
      subAccountSid,
      subAccountAuthToken,
    );

    await subAccountClient.messaging.v1
      .services(messagingServiceSid)
      .phoneNumbers.create({
        phoneNumberSid,
      });
  }

  private async configureMessagingServiceWebhook(
    subAccountSid: string,
    subAccountAuthToken: string,
    messagingServiceSid: string,
  ): Promise<void> {
    if (!this.smsWebhookUrl && !this.statusWebhookUrl) {
      this.logInfo(
        'TWILIO_SMS_WEBHOOK_URL and TWILIO_STATUS_WEBHOOK_URL are not set, skipping Messaging Service webhook configuration',
      );
      return;
    }

    const subAccountClient = this.getSubAccountClient(
      subAccountSid,
      subAccountAuthToken,
    );

    const updatePayload: {
      inboundRequestUrl?: string;
      inboundMethod?: 'POST';
      statusCallback?: string;
    } = {};

    if (this.smsWebhookUrl) {
      updatePayload.inboundRequestUrl = this.smsWebhookUrl;
      updatePayload.inboundMethod = 'POST';
    }

    if (this.statusWebhookUrl) {
      updatePayload.statusCallback = this.statusWebhookUrl;
    }

    await subAccountClient.messaging.v1
      .services(messagingServiceSid)
      .update(updatePayload);
  }

  private async configureIncomingPhoneNumberVoiceWebhook(
    subAccountSid: string,
    subAccountAuthToken: string,
    phoneNumberSid: string,
  ): Promise<void> {
    await this.configureIncomingPhoneNumberWebhooks(
      subAccountSid,
      subAccountAuthToken,
      phoneNumberSid,
    );
  }

  async setupBusinessOnboarding(
    setupDto: TwilioBusinessOnboardingSetupDto,
  ): Promise<TwilioBusinessOnboardingSetupResult> {
    const parsedMobile = this.parseMobileNumber(setupDto.mobileNumber);
    const friendlyName = `${setupDto.businessName} - ${setupDto.ownerName}`;
    const createdSubAccount = await this.createSubAccount({ friendlyName });

    const preferredAreaCode = this.getFallbackAreaCode(
      parsedMobile.e164,
      parsedMobile.countryCode,
    );

    // Script flow: try to purchase the requested business number first.
    // Optional fallback: if unavailable and fallback enabled, get a similar local number.
    const purchased = await this.purchasePhoneNumber(
      createdSubAccount.accountSid,
      createdSubAccount.authToken,
      parsedMobile.e164,
      undefined,
      parsedMobile.countryCode,
      'Lucien AI Line',
    ).catch(async (error: unknown) => {
      if (!setupDto.fallbackToSimilar) {
        throw error;
      }

      this.logInfo(
        `Requested number ${parsedMobile.e164} is unavailable; retrying with available local number in ${parsedMobile.countryCode}`,
      );

      return this.purchasePhoneNumber(
        createdSubAccount.accountSid,
        createdSubAccount.authToken,
        undefined,
        preferredAreaCode,
        parsedMobile.countryCode,
        'Lucien AI Line',
      );
    });

    const messagingService = await this.createMessagingService(
      createdSubAccount.accountSid,
      createdSubAccount.authToken,
      `${friendlyName} Messaging Service`,
    );

    await this.attachPhoneNumberToMessagingService(
      createdSubAccount.accountSid,
      createdSubAccount.authToken,
      messagingService.sid,
      purchased.sid,
    );

    await this.configureMessagingServiceWebhook(
      createdSubAccount.accountSid,
      createdSubAccount.authToken,
      messagingService.sid,
    );

    await this.configureIncomingPhoneNumberVoiceWebhook(
      createdSubAccount.accountSid,
      createdSubAccount.authToken,
      purchased.sid,
    );

    return {
      accountSid: createdSubAccount.accountSid,
      authToken: createdSubAccount.authToken,
      twilioMobileNumber: purchased.phoneNumber,
      messagingServiceSid: messagingService.sid,
    };
  }

  /**
   * Send SMS via a sub-account
   * @param subAccountSid - Sub-account SID
   * @param subAccountAuthToken - Sub-account auth token
   * @param from - From phone number (must be owned by sub-account)
   * @param to - To phone number (customer)
   * @param body - SMS message body
   * @returns Sent message details
   */
  async sendSmsViaSubaccount(
    subAccountSid: string,
    subAccountAuthToken: string,
    from: string,
    to: string,
    body: string,
    messagingServiceSid?: string,
  ): Promise<{ sid?: string; status?: string }> {
    if (!this.isEnabled) {
      throw new BadRequestException('Twilio integration is not enabled');
    }

    const subAccountClient = this.getSubAccountClient(
      subAccountSid,
      subAccountAuthToken,
    );

    try {
      this.logInfo(
        `[SMS] Sending via subaccount ${subAccountSid.substring(0, 10)}... from ${messagingServiceSid ? `messagingService:${messagingServiceSid}` : from} to ${to}`,
      );
      this.emitConsoleLog('log', '[TwilioService] SMS send attempt', {
        subAccountSid: this.maskSecret(subAccountSid),
        from: this.maskPhoneValue(from),
        to: this.maskPhoneValue(to),
        messagingServiceSid: messagingServiceSid || undefined,
        bodyLength: body.length,
        hasStatusCallback: !!this.statusWebhookUrl,
      });

      const payload: {
        from?: string;
        to: string;
        body: string;
        messagingServiceSid?: string;
        statusCallback?: string;
      } = {
        to: to,
        body: body,
      };

      if (messagingServiceSid?.trim()) {
        payload.messagingServiceSid = messagingServiceSid.trim();
      } else {
        payload.from = from;
      }

      if (this.statusWebhookUrl) {
        payload.statusCallback = this.statusWebhookUrl;
      }

      const message = await subAccountClient.messages.create(payload);

      this.logInfo(
        `[SMS] Message sent successfully via subaccount. SID: ${message.sid}, Status: ${message.status}`,
      );
      this.emitConsoleLog('log', '[TwilioService] SMS send success', {
        subAccountSid: this.maskSecret(subAccountSid),
        messageSid: message.sid,
        status: message.status,
        from: this.maskPhoneValue(payload.from),
        to: this.maskPhoneValue(payload.to),
        messagingServiceSid: payload.messagingServiceSid,
      });

      return message;
    } catch (error: unknown) {
      const errorMessage = this.describeTwilioError(error);
      this.logError(
        `Failed to send SMS via subaccount ${subAccountSid}: ${errorMessage}`,
        error,
      );
      this.emitConsoleLog('error', '[TwilioService] SMS send failed', {
        subAccountSid: this.maskSecret(subAccountSid),
        from: this.maskPhoneValue(from),
        to: this.maskPhoneValue(to),
        messagingServiceSid: messagingServiceSid || undefined,
        bodyLength: body.length,
        errorMessage,
        error: this.serializeError(error),
      });
      throw new BadRequestException(
        `Failed to send SMS via subaccount: ${errorMessage}`,
      );
    }
  }

  async fetchMessageViaSubaccount(
    subAccountSid: string,
    subAccountAuthToken: string,
    messageSid: string,
  ): Promise<{
    sid: string;
    status?: string;
    errorCode?: number | null;
    errorMessage?: string | null;
  }> {
    if (!this.isEnabled) {
      throw new BadRequestException('Twilio integration is not enabled');
    }

    const subAccountClient = this.getSubAccountClient(
      subAccountSid,
      subAccountAuthToken,
    );

    try {
      const message = await subAccountClient.messages(messageSid).fetch();
      this.emitConsoleLog('log', '[TwilioService] SMS status fetch success', {
        subAccountSid: this.maskSecret(subAccountSid),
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
      };
    } catch (error: unknown) {
      const errorMessage = this.describeTwilioError(error);
      this.logError(
        `Failed to fetch SMS status via subaccount ${subAccountSid} sid=${messageSid}: ${errorMessage}`,
        error,
      );
      this.emitConsoleLog('error', '[TwilioService] SMS status fetch failed', {
        subAccountSid: this.maskSecret(subAccountSid),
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
}
