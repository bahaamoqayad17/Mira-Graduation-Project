import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SquareOAuthService } from './square-oauth.service';

const SQUARE_API_VERSION = '2024-11-20';

export interface SquareTokenContext {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  locationId: string;
  merchantId: string;
  environment: 'sandbox' | 'production';
}

export interface SquareAvailabilityQuery {
  start_at_range: {
    start_at: string;
    end_at: string;
  };
  location_id: string;
  segment_filters?: Array<{
    service_variation_id: string;
    team_member_id_filter?: {
      any?: string[];
      all?: string[];
      none?: string[];
    };
  }>;
}

export interface SquareAvailabilitySlot {
  start_at: string;
  location_id: string;
  appointment_segments: Array<{
    duration_minutes: number;
    team_member_id: string;
    service_variation_id: string;
    service_variation_version: number;
  }>;
}

export interface SquareBookingData {
  start_at: string; // ISO 8601
  location_id: string;
  customer_id?: string;
  customer_note?: string;
  seller_note?: string;
  appointment_segments: Array<{
    duration_minutes: number;
    team_member_id: string;
    service_variation_id: string;
    service_variation_version?: number;
  }>;
}

export interface SquareBooking {
  id: string;
  version: number;

  status:
    | 'PENDING'
    | 'ACCEPTED'
    | 'DECLINED'
    | 'CANCELLED_BY_CUSTOMER'
    | 'CANCELLED_BY_SELLER';

  location_id: string;

  start_at: string; // ISO 8601 UTC
  end_at: string; // ISO 8601 UTC

  customer_id?: string;
  customer_note?: string;
  seller_note?: string;

  appointment_segments: Array<{
    service_variation_id: string;
    service_variation_version: number;
    duration_minutes: number;
    team_member_id?: string;
  }>;

  created_at: string; // ISO 8601 UTC
  updated_at: string; // ISO 8601 UTC
}

export interface SquareCatalogItem {
  id: string;
  type: string;
  version?: number;
  is_deleted?: boolean;
  item_data?: {
    name: string;
    description?: string;
    category_id?: string; // deprecated by Square but still returned for older catalogs
    categories?: Array<{
      id: string;
      ordinal?: number;
    }>;
    variations?: Array<{
      id: string;
      item_variation_data?: {
        name: string;
        price_money?: {
          amount: number;
          currency: string;
        };
        service_duration?: number; // in milliseconds
      };
    }>;
  };
  category_data?: {
    name?: string;
    category_type?: string;
  };
}

export interface SquareCustomer {
  id: string;
  given_name?: string;
  family_name?: string;
  email_address?: string;
  phone_number?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SquareCustomerData {
  given_name?: string;
  family_name?: string;
  email_address?: string;
  phone_number?: string;
  note?: string;
  referenceId?: string;
}

export interface SquareApiError {
  category: string;
  code: string;
  detail?: string;
  field?: string;
}

export interface SquareApiResponse<T> {
  data?: T;
  errors?: SquareApiError[];
  cursor?: string;
}

@Injectable()
export class SquareApiClient {
  private readonly logger = new Logger(SquareApiClient.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly squareOAuthService: SquareOAuthService,
  ) {}

  /**
   * Get the base URL for Square API calls based on environment
   */
  private getBaseUrl(environment: 'sandbox' | 'production'): string {
    return environment === 'production'
      ? 'https://connect.squareup.com'
      : 'https://connect.squareupsandbox.com';
  }

  /**
   * Check if token needs refresh (within 24 hours of expiration)
   */
  private needsTokenRefresh(expiresAt?: Date): boolean {
    if (!expiresAt) return false;
    const now = new Date();
    const refreshThreshold = new Date(
      expiresAt.getTime() - 24 * 60 * 60 * 1000,
    ); // 24 hours before expiry
    return now >= refreshThreshold;
  }

  /**
   * Get a valid access token, refreshing if necessary
   */
  async getValidToken(context: SquareTokenContext): Promise<string> {
    if (this.needsTokenRefresh(context.expiresAt) && context.refreshToken) {
      this.logger.log(
        `Token expiring soon for merchant ${context.merchantId}, refreshing...`,
      );
      try {
        const refreshResult = await this.squareOAuthService.refreshAccessToken(
          context.refreshToken,
        );
        // Note: Caller should persist the new tokens
        this.logger.log(`Token refreshed for merchant ${context.merchantId}`);
        return refreshResult.access_token;
      } catch (error) {
        this.logger.error(
          `Failed to refresh token for merchant ${context.merchantId}`,
          error,
        );
        // Fall back to existing token
      }
    }
    return context.accessToken;
  }

  /**
   * Make an authenticated API request to Square
   */
  private async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    endpoint: string,
    context: SquareTokenContext,
    body?: unknown,
  ): Promise<SquareApiResponse<T>> {
    const baseUrl = this.getBaseUrl(context.environment);
    const url = `${baseUrl}${endpoint}`;
    const accessToken = await this.getValidToken(context);

    const startTime = Date.now();
    this.logger.log(
      `Square API ${method} ${endpoint} for merchant ${context.merchantId}`,
    );

    try {
      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'Square-Version': SQUARE_API_VERSION,
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      const duration = Date.now() - startTime;
      const data = (await response.json()) as Record<string, unknown>;

      if (!response.ok) {
        const errors = data.errors as SquareApiError[] | undefined;
        this.logger.error(
          `Square API error: ${method} ${endpoint} returned ${response.status} in ${duration}ms`,
          { errors, merchantId: context.merchantId },
        );
        return {
          errors: errors || [
            {
              category: 'API_ERROR',
              code: 'UNKNOWN',
              detail: `HTTP ${response.status}`,
            },
          ],
        };
      }

      this.logger.log(
        `Square API ${method} ${endpoint} completed in ${duration}ms`,
      );
      return { data: data as T, cursor: data.cursor as string | undefined };
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.error(
        `Square API request failed: ${method} ${endpoint} in ${duration}ms`,
        error instanceof Error ? error.message : error,
      );
      return {
        errors: [
          {
            category: 'NETWORK_ERROR',
            code: 'REQUEST_FAILED',
            detail: error instanceof Error ? error.message : 'Unknown error',
          },
        ],
      };
    }
  }

  // ==================== Bookings API ====================

  /**
   * Search for available time slots
   * https://developer.squareup.com/reference/square/bookings-api/search-availability
   */
  async searchAvailability(
    context: SquareTokenContext,
    query: SquareAvailabilityQuery,
  ): Promise<SquareApiResponse<{ availabilities: SquareAvailabilitySlot[] }>> {
    return this.request('POST', '/v2/bookings/availability/search', context, {
      query: {
        filter: {
          start_at_range: {
            start_at: query.start_at_range.start_at,
            end_at: query.start_at_range.end_at,
          },
          location_id: query.location_id,
          segment_filters: query.segment_filters,
        },
      },
    });
  }

  /**
   * Create a booking
   * https://developer.squareup.com/reference/square/bookings-api/create-booking
   */
  async createBooking(
    context: SquareTokenContext,
    bookingData: SquareBookingData,
    idempotencyKey?: string,
  ): Promise<SquareApiResponse<{ booking: SquareBooking }>> {
    return this.request('POST', '/v2/bookings', context, {
      booking: bookingData,
      idempotency_key: idempotencyKey || this.generateIdempotencyKey(),
    });
  }

  /**
   * Retrieve a booking by ID
   * https://developer.squareup.com/reference/square/bookings-api/retrieve-booking
   */
  async getBooking(
    context: SquareTokenContext,
    bookingId: string,
  ): Promise<SquareApiResponse<{ booking: SquareBooking }>> {
    return this.request('GET', `/v2/bookings/${bookingId}`, context);
  }

  /**
   * Update a booking
   * https://developer.squareup.com/reference/square/bookings-api/update-booking
   */
  async updateBooking(
    context: SquareTokenContext,
    bookingId: string,
    bookingData: Partial<SquareBookingData>,
    version: number,
  ): Promise<SquareApiResponse<{ booking: SquareBooking }>> {
    return this.request('PUT', `/v2/bookings/${bookingId}`, context, {
      booking: {
        ...bookingData,
        version,
      },
      idempotencyKey: this.generateIdempotencyKey(),
    });
  }

  /**
   * Cancel a booking
   * https://developer.squareup.com/reference/square/bookings-api/cancel-booking
   */
  async cancelBooking(
    context: SquareTokenContext,
    bookingId: string,
    version: number,
    cancellationReason?: string,
  ): Promise<SquareApiResponse<{ booking: SquareBooking }>> {
    return this.request('POST', `/v2/bookings/${bookingId}/cancel`, context, {
      bookingVersion: version,
      cancellationReason,
      idempotencyKey: this.generateIdempotencyKey(),
    });
  }

  /**
   * List bookings
   * https://developer.squareup.com/reference/square/bookings-api/list-bookings
   */
  async listBookings(
    context: SquareTokenContext,
    filters?: {
      startAtMin?: string;
      startAtMax?: string;
      locationId?: string;
      teamMemberId?: string;
      customerId?: string;
      cursor?: string;
      limit?: number;
    },
  ): Promise<SquareApiResponse<{ bookings: SquareBooking[] }>> {
    const params = new URLSearchParams();
    if (filters?.locationId) params.set('location_id', filters.locationId);
    if (filters?.teamMemberId)
      params.set('team_member_id', filters.teamMemberId);
    if (filters?.customerId) params.set('customer_id', filters.customerId);
    if (filters?.cursor) params.set('cursor', filters.cursor);
    if (filters?.limit) params.set('limit', filters.limit.toString());

    const queryString = params.toString();
    const endpoint = queryString
      ? `/v2/bookings?${queryString}`
      : '/v2/bookings';

    return this.request('GET', endpoint, context);
  }

  // ==================== Catalog API ====================

  /**
   * List catalog items
   * https://developer.squareup.com/reference/square/catalog-api/list-catalog
   */
  async listCatalog(
    context: SquareTokenContext,
    types?: string[],
    cursor?: string,
    options?: {
      includeRelatedObjects?: boolean;
      productType?: string;
      limit?: number;
    },
  ): Promise<
    SquareApiResponse<{
      objects: SquareCatalogItem[];
      related_objects?: SquareCatalogItem[];
    }>
  > {
    const endpoint = '/v2/catalog/search';
    const body: Record<string, unknown> = {
      object_types: types?.length ? types : ['ITEM'],
    };

    if (cursor) {
      body.cursor = cursor;
    }

    if (typeof options?.limit === 'number') {
      body.limit = options.limit;
    }

    if (options?.includeRelatedObjects) {
      body.include_related_objects = true;
    }

    if (options?.productType?.trim()) {
      body.query = {
        exact_query: {
          attribute_name: 'product_type',
          attribute_value: options.productType.trim(),
        },
      };
    }

    return this.request('POST', endpoint, context, body);
  }

  /**
   * Retrieve a catalog object by ID
   * https://developer.squareup.com/reference/square/catalog-api/retrieve-catalog-object
   */
  async getCatalogObject(
    context: SquareTokenContext,
    objectId: string,
    includeRelatedObjects?: boolean,
  ): Promise<SquareApiResponse<{ object: SquareCatalogItem }>> {
    const params = new URLSearchParams();
    if (includeRelatedObjects) params.set('include_related_objects', 'true');

    const queryString = params.toString();
    const endpoint = queryString
      ? `/v2/catalog/object/${objectId}?${queryString}`
      : `/v2/catalog/object/${objectId}`;

    return this.request('GET', endpoint, context);
  }

  // ==================== Customers API ====================

  /**
   * List customers
   * https://developer.squareup.com/reference/square/customers-api/list-customers
   */
  async listCustomers(
    context: SquareTokenContext,
    cursor?: string,
    limit?: number,
  ): Promise<SquareApiResponse<{ customers: SquareCustomer[] }>> {
    const params = new URLSearchParams();
    if (cursor) params.set('cursor', cursor);
    if (limit) params.set('limit', limit.toString());

    const queryString = params.toString();
    const endpoint = queryString
      ? `/v2/customers?${queryString}`
      : '/v2/customers';

    return this.request('GET', endpoint, context);
  }

  /**
   * Retrieve a customer by ID
   * https://developer.squareup.com/reference/square/customers-api/retrieve-customer
   */
  async getCustomer(
    context: SquareTokenContext,
    customerId: string,
  ): Promise<SquareApiResponse<{ customer: SquareCustomer }>> {
    return this.request('GET', `/v2/customers/${customerId}`, context);
  }

  /**
   * Create a customer
   * https://developer.squareup.com/reference/square/customers-api/create-customer
   */
  async createCustomer(
    context: SquareTokenContext,
    customerData: SquareCustomerData,
    idempotencyKey?: string,
  ): Promise<SquareApiResponse<{ customer: SquareCustomer }>> {
    return this.request('POST', '/v2/customers', context, {
      ...customerData,
      idempotencyKey: idempotencyKey || this.generateIdempotencyKey(),
    });
  }

  /**
   * Update a customer
   * https://developer.squareup.com/reference/square/customers-api/update-customer
   */
  async updateCustomer(
    context: SquareTokenContext,
    customerId: string,
    customerData: Partial<SquareCustomerData>,
  ): Promise<SquareApiResponse<{ customer: SquareCustomer }>> {
    return this.request(
      'PUT',
      `/v2/customers/${customerId}`,
      context,
      customerData,
    );
  }

  /**
   * Delete a customer
   * https://developer.squareup.com/reference/square/customers-api/delete-customer
   */
  async deleteCustomer(
    context: SquareTokenContext,
    customerId: string,
  ): Promise<SquareApiResponse<Record<string, never>>> {
    return this.request('DELETE', `/v2/customers/${customerId}`, context);
  }

  /**
   * Search customers by phone number
   * https://developer.squareup.com/reference/square/customers-api/search-customers
   */
  async searchCustomersByPhone(
    context: SquareTokenContext,
    phoneNumber: string,
  ): Promise<SquareApiResponse<{ customers: SquareCustomer[] }>> {
    return this.request('POST', '/v2/customers/search', context, {
      query: {
        filter: {
          phoneNumber: {
            exact: phoneNumber,
          },
        },
      },
    });
  }

  // ==================== Team Members API ====================

  /**
   * Search team members
   * https://developer.squareup.com/reference/square/team-api/search-team-members
   */
  async searchTeamMembers(context: SquareTokenContext): Promise<
    SquareApiResponse<{
      team_member_booking_profiles: Array<{
        team_member_id: string;
        display_name: string;
        is_bookable: boolean;
      }>;
    }>
  > {
    return this.request(
      'GET',
      '/v2/bookings/team-member-booking-profiles',
      context,
    );
  }

  // ==================== Locations API ====================

  /**
   * List locations
   * https://developer.squareup.com/reference/square/locations-api/list-locations
   */
  async listLocations(context: SquareTokenContext): Promise<
    SquareApiResponse<{
      locations: Array<{
        id: string;
        name: string;
        status: string;
        timezone?: string;
      }>;
    }>
  > {
    return this.request('GET', '/v2/locations', context);
  }

  // ==================== Utilities ====================

  /**
   * Generate a unique idempotency key
   */
  private generateIdempotencyKey(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
  }

  /**
   * Build token context from business document
   */
  buildContextFromBusiness(business: {
    square?: {
      access_token?: string;
      refresh_token?: string;
      expires_at?: Date;
      location_id?: string;
      merchant_id?: string;
      environment?: string;
    };
  }): SquareTokenContext | null {
    if (
      !business.square?.access_token ||
      !business.square?.merchant_id ||
      !business.square?.location_id
    ) {
      return null;
    }

    return {
      accessToken: business.square.access_token,
      refreshToken: business.square.refresh_token,
      expiresAt: business.square.expires_at,
      locationId: business.square.location_id,
      merchantId: business.square.merchant_id,
      environment:
        business.square.environment === 'production' ? 'production' : 'sandbox',
    };
  }
}
