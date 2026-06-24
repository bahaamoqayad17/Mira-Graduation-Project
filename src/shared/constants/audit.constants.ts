export const AUDIT_OUTCOMES = ['success', 'failed'] as const;
export type AuditOutcome = (typeof AUDIT_OUTCOMES)[number];

export const AUDIT_ACTOR_TYPES = ['user', 'system'] as const;
export type AuditActorType = (typeof AUDIT_ACTOR_TYPES)[number];

export const AUDIT_RESOURCES = {
  business: 'business',
  aiSettings: 'ai_settings',
  teamMember: 'team_member',
  subscription: 'subscription',
  payment: 'payment',
  booking: 'booking',
  platformSettings: 'platform_settings',
} as const;

export const AUDIT_SOURCES = {
  onboarding: 'onboarding',
  stripeWebhookPlatform: 'stripe_webhook_platform',
  stripeWebhookConnect: 'stripe_webhook_connect',
  squareOauthCallback: 'square_oauth_callback',
  api: 'api',
} as const;

export const AUDIT_ACTIONS = {
  setupMiraUserCreated: 'setup_mira.user.created',
  setupMiraBusinessCreated: 'setup_mira.business.created',
  setupMiraBillingSetupIntentCreated: 'setup_mira.billing.setup_intent.created',
  setupMiraActivated: 'setup_mira.activated',
  businessCreated: 'business.created',
  businessUpdated: 'business.updated',
  businessDeleted: 'business.deleted',
  aiSettingsUpdated: 'business.ai_settings.updated',
  stripeConnectCreated: 'business.stripe_connect.created',
  calendarProviderUpdated: 'business.calendar_provider.updated',
  squareOauthConnected: 'business.square.oauth_connected',
  squareOauthFailed: 'business.square.oauth_failed',
  squareLocationStored: 'business.square.location_stored',
  teamMemberCreated: 'team_member.created',
  teamMemberUpdated: 'team_member.updated',
  teamMemberDeleted: 'team_member.deleted',
  teamMemberAvailabilityUpdated: 'team_member.availability.updated',
  subscriptionCheckoutStarted: 'subscription.checkout.started',
  subscriptionPaymentSucceeded: 'subscription.payment.succeeded',
  subscriptionPaymentFailed: 'subscription.payment.failed',
  bookingPaymentSucceeded: 'booking.payment.succeeded',
  bookingPaymentFailed: 'booking.payment.failed',
  twilioProvisionSucceeded: 'business.twilio.provision_succeeded',
  twilioProvisionFailed: 'business.twilio.provision_failed',
  twilioMobileBackfilled: 'business.twilio.mobile_backfilled',
  platformSettingsUpdated: 'admin.platform_settings.updated',
} as const;
