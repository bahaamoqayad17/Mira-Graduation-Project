/**
 * Application-wide constants
 */

export const API_PREFIX = 'api';
export const DEFAULT_PORT = 3000;

export const ROLES = {
  ADMIN: 'admin',
  OWNER: 'owner',
  MANAGER: 'manager',
  STAFF: 'staff',
  PROVIDER: 'provider',
  USER: 'user',
} as const;

export const BOOKING_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show',
} as const;

export const PAYMENT_STATUS = {
  UNPAID: 'unpaid',
  REQUIRES_PAYMENT: 'requires_payment',
  PAID: 'paid',
  REFUNDED: 'refunded',
} as const;

export const BUSINESS_STATUS = {
  ACTIVE: 'active',
  PAUSED: 'paused',
  SUSPENDED: 'suspended',
} as const;
