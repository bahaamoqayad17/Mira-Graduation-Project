/**
 * Square OAuth scopes per Square API / tool area.
 * All names and groupings aligned with:
 * https://developer.squareup.com/docs/oauth-api/square-permissions
 */

/** Scopes required for Square tools by area (matches Square Permissions Reference) */
export const SQUARE_SCOPES_BY_TOOL = {
  /** Locations API, Merchants API — ListLocations, RetrieveLocation, ListMerchants, RetrieveMerchant */
  MERCHANT_PROFILE: ['MERCHANT_PROFILE_READ', 'EMPLOYEES_READ'] as const,

  /** Bookings API — SearchAvailability, List/Retrieve/Create/Update/CancelBooking, business/team-member profiles */
  BOOKINGS: [
    'APPOINTMENTS_READ',
    'APPOINTMENTS_WRITE',
    'APPOINTMENTS_BUSINESS_SETTINGS_READ',
    'APPOINTMENTS_ALL_READ',
    'APPOINTMENTS_ALL_WRITE',
  ] as const,

  /**
   * Payments API, Refunds API — CreatePayment, GetPayment, ListPayments, RefundPayment, etc.
   * Add PAYMENTS_WRITE_ADDITIONAL_RECIPIENTS only if collecting application fees on payments.
   */
  PAYMENTS: ['PAYMENTS_READ', 'PAYMENTS_WRITE'] as const,

  /** Customers API — CreateCustomer, UpdateCustomer, SearchCustomers, RetrieveCustomer */
  CUSTOMERS: ['CUSTOMERS_READ', 'CUSTOMERS_WRITE'] as const,

  /** Orders API — CreateOrder, SearchOrders, RetrieveOrder, PayOrder (needed for checkout/payment links) */
  ORDERS: ['ORDERS_READ', 'ORDERS_WRITE'] as const,

  /** Catalog/Items — if you sync services or items to Square */
  CATALOG: ['ITEMS_READ', 'ITEMS_WRITE'] as const,

  /** Team/Employees — list team members for booking providers */
  TEAM: ['EMPLOYEES_READ'] as const,
} as const;

export type SquareToolScopeKey = keyof typeof SQUARE_SCOPES_BY_TOOL;

/** Default scopes for this app: merchant profile, bookings, payments, customers, orders */
export const SQUARE_DEFAULT_OAUTH_SCOPES = [
  ...SQUARE_SCOPES_BY_TOOL.MERCHANT_PROFILE,
  ...SQUARE_SCOPES_BY_TOOL.BOOKINGS,
  ...SQUARE_SCOPES_BY_TOOL.PAYMENTS,
  ...SQUARE_SCOPES_BY_TOOL.CUSTOMERS,
  ...SQUARE_SCOPES_BY_TOOL.ORDERS,
  ...SQUARE_SCOPES_BY_TOOL.CATALOG,
] as const;

/** Union of all default scope strings for type-safe usage */
export type SquareOAuthScope = (typeof SQUARE_DEFAULT_OAUTH_SCOPES)[number];

/** Build scope string for Square authorize URL (space- or +-separated) */
export function buildSquareScopeString(
  tools?: SquareToolScopeKey[],
  additionalScopes?: string[],
): string {
  const scopeSet = new Set<string>();
  if (tools?.length) {
    for (const tool of tools) {
      const scopes = SQUARE_SCOPES_BY_TOOL[tool];
      if (scopes) scopes.forEach((s) => scopeSet.add(s));
    }
  } else {
    SQUARE_DEFAULT_OAUTH_SCOPES.forEach((s) => scopeSet.add(s));
  }
  additionalScopes?.forEach((s) => scopeSet.add(s));
  return [...scopeSet].join(' ');
}
