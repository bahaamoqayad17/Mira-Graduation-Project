import { Injectable, BadRequestException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BaseIntegrationService } from '../common/base-integration.service';
import {
  buildSquareScopeString,
  SquareToolScopeKey,
} from './constants/square-scopes.constant';

const SQUARE_API_VERSION = '2024-11-20';

const OAUTH_BASE_URL = {
  sandbox: 'https://connect.squareupsandbox.com/oauth2',
  production: 'https://connect.squareup.com/oauth2',
} as const;

export type SquareOAuthConfig = {
  applicationId: string;
  applicationSecret: string;
  oauthRedirectUri: string;
  environment: 'sandbox' | 'production';
  enabled: boolean;
};

export interface ObtainTokenResult {
  access_token: string;
  token_type: string;
  expires_at: string;
  merchant_id: string;
  refresh_token?: string;
  refresh_token_expires_at?: string;
  short_lived?: boolean;
}

@Injectable()
export class SquareOAuthService
  extends BaseIntegrationService
  implements OnModuleInit
{
  private config: SquareOAuthConfig | null = null;
  private isInitialized = false;
  private initializationPromise: Promise<void> | null = null;

  constructor(configService: ConfigService) {
    super(configService, 'Square OAuth');
  }

  async onModuleInit(): Promise<void> {
    await this.initialize();
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;
    if (this.initializationPromise) return this.initializationPromise;
    this.initializationPromise = this._doInitialize();
    try {
      await this.initializationPromise;
      this.isInitialized = true;
    } catch (e) {
      this.initializationPromise = null;
      throw e;
    }
  }

  private async _doInitialize(): Promise<void> {
    const raw = this.configService.get<{
      applicationId?: string;
      applicationSecret?: string;
      oauthRedirectUri?: string;
      environment?: string;
      enabled?: boolean;
    }>('integrations.square');

    if (!raw?.enabled) {
      this.logInfo('Square OAuth integration is disabled');
      return;
    }

    const applicationId = (raw.applicationId ?? '').trim();
    const applicationSecret = (raw.applicationSecret ?? '').trim();
    const oauthRedirectUri = (raw.oauthRedirectUri ?? '').trim();
    const environment =
      raw.environment === 'production' ? 'production' : 'sandbox';

    if (!applicationId) {
      this.logInfo('Square Application ID not set; OAuth will be unavailable');
      return;
    }

    if (!applicationSecret) {
      this.logInfo(
        'Square Application Secret not set; OAuth code flow will be unavailable',
      );
      return;
    }

    if (!oauthRedirectUri) {
      this.logInfo(
        'Square OAuth redirect URI not set; register it in Developer Console',
      );
    }

    this.config = {
      applicationId,
      applicationSecret,
      oauthRedirectUri: oauthRedirectUri || `https://example.com/callback`,
      environment,
      enabled: true,
    };
    this.logInfo(
      `Square OAuth initialized (env=${environment}, redirect=${this.config.oauthRedirectUri ? 'set' : 'missing'})`,
    );
  }

  async healthCheck(): Promise<boolean> {
    return !!(
      this.config?.enabled &&
      this.config.applicationId &&
      this.config.applicationSecret
    );
  }

  private get baseUrl(): string {
    return this.config
      ? OAUTH_BASE_URL[this.config.environment]
      : OAUTH_BASE_URL.sandbox;
  }

  private ensureOAuthReady(): void {
    if (!this.config?.enabled || !this.config.applicationId) {
      throw new BadRequestException(
        'Square OAuth is not configured or disabled',
      );
    }
    if (!this.config.applicationSecret) {
      throw new BadRequestException(
        'Square Application Secret is required for OAuth code flow',
      );
    }
  }

  /**
   * Build the Square authorization URL for the OAuth code flow.
   * @param state CSRF token (e.g. include businessId + nonce); will be returned in callback.
   * @param scope Optional scope string; if omitted, uses default scopes for this app.
   * @param tools Optional list of tool keys to request scopes for (overrides scope if both provided).
   * @param additionalScopes Optional extra scope strings.
   */
  getAuthorizationUrl(params: {
    state: string;
    scope?: string;
    tools?: SquareToolScopeKey[];
    additionalScopes?: string[];
  }): string {
    this.ensureOAuthReady();
    const scope =
      params.scope ??
      buildSquareScopeString(params.tools, params.additionalScopes);
    const url = new URL(`${this.baseUrl}/authorize`);
    url.searchParams.set('client_id', this.config!.applicationId);
    url.searchParams.set('scope', scope);
    // Square Sandbox OAuth does not support the session parameter.
    // Keep explicit sign-in behavior only for production.
    if (this.config!.environment === 'production') {
      url.searchParams.set('session', 'false');
    }
    url.searchParams.set('state', params.state);
    if (this.config!.oauthRedirectUri) {
      url.searchParams.set('redirect_uri', this.config!.oauthRedirectUri);
    }
    return url.toString();
  }

  /**
   * Exchange an authorization code for access and refresh tokens (OAuth code flow).
   */
  async exchangeCodeForTokens(code: string): Promise<ObtainTokenResult> {
    this.ensureOAuthReady();
    const trimmed = (code ?? '').trim();
    if (!trimmed) {
      throw new BadRequestException('Authorization code is required');
    }
    const redirectUri = (this.config!.oauthRedirectUri ?? '').trim();
    if (!redirectUri || redirectUri === 'https://example.com/callback') {
      throw new BadRequestException(
        'Square OAuth redirect URI is not configured. Set SQUARE_OAUTH_REDIRECT_URI to the exact callback URL (e.g. https://your-api.com/api/v1/integrations/square/oauth/callback).',
      );
    }

    const body = {
      grant_type: 'authorization_code',
      client_id: this.config!.applicationId,
      client_secret: this.config!.applicationSecret,
      code: trimmed,
      redirect_uri: redirectUri,
    };

    const res = await fetch(`${this.baseUrl}/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Square-Version': SQUARE_API_VERSION,
      },
      body: JSON.stringify(body),
    });

    const data = (await res.json()) as ObtainTokenResult & {
      message?: string;
      errors?: unknown[];
    };
    if (!res.ok) {
      const msg =
        (data as { message?: string }).message ??
        (data as { errors?: { detail?: string }[] }).errors?.[0]?.detail ??
        `Square token exchange failed: ${res.status}`;
      this.logError(msg, new Error(JSON.stringify(data)));
      throw new BadRequestException(msg);
    }

    if (!data.access_token || !data.merchant_id) {
      throw new BadRequestException('Invalid token response from Square');
    }

    return data as ObtainTokenResult;
  }

  /**
   * Refresh an access token using a refresh token (OAuth code flow).
   * Use at least every 7 days; access tokens expire in 30 days.
   */
  async refreshAccessToken(refreshToken: string): Promise<ObtainTokenResult> {
    this.ensureOAuthReady();
    const trimmed = (refreshToken ?? '').trim();
    if (!trimmed) {
      throw new BadRequestException('Refresh token is required');
    }

    const body = {
      grant_type: 'refresh_token',
      client_id: this.config!.applicationId,
      client_secret: this.config!.applicationSecret,
      refresh_token: trimmed,
    };

    const res = await fetch(`${this.baseUrl}/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Square-Version': SQUARE_API_VERSION,
      },
      body: JSON.stringify(body),
    });

    const data = (await res.json()) as ObtainTokenResult & {
      message?: string;
      errors?: unknown[];
    };
    if (!res.ok) {
      const msg =
        (data as { message?: string }).message ??
        (data as { errors?: { detail?: string }[] }).errors?.[0]?.detail ??
        `Square token refresh failed: ${res.status}`;
      this.logError(msg, new Error(JSON.stringify(data)));
      throw new BadRequestException(msg);
    }

    if (!data.access_token || !data.merchant_id) {
      throw new BadRequestException('Invalid refresh response from Square');
    }

    return data as ObtainTokenResult;
  }

  /**
   * Fetch the merchant's locations using a merchant access token.
   * Returns an array of locations (may be empty).
   */
  async getMerchantLocations(accessToken: string): Promise<any[]> {
    this.ensureOAuthReady();
    const token = (accessToken ?? '').trim();
    if (!token) {
      throw new BadRequestException(
        'Access token is required to fetch locations',
      );
    }

    const res = await fetch(`${this.getApiBaseUrl()}/v2/locations`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Square-Version': SQUARE_API_VERSION,
        'Content-Type': 'application/json',
      },
    });

    let data: any = {};
    try {
      data = await res.json();
    } catch (e) {
      this.logError(
        'Failed to parse locations response from Square',
        e as Error,
      );
      return [];
    }

    if (!res.ok) {
      const msg =
        data?.message ?? `Square locations request failed: ${res.status}`;
      this.logError(msg, new Error(JSON.stringify(data)));
      return [];
    }

    return data.locations ?? [];
  }

  /** Return the OAuth environment (sandbox vs production) for stored tokens */
  getEnvironment(): 'sandbox' | 'production' {
    return this.config?.environment ?? 'sandbox';
  }

  /** Base URL for Square API calls (v2) — use with merchant access_token */
  getApiBaseUrl(): string {
    return this.config?.environment === 'production'
      ? 'https://connect.squareup.com'
      : 'https://connect.squareupsandbox.com';
  }
}
