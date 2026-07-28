import { registerAs } from '@nestjs/config';

/**
 * Integration configurations
 * Access via: ConfigService.get('integrations')
 */
export default registerAs('integrations', () => ({
  stripe: {
    apiKey: process.env.STRIPE_PUBLISH_KEY,
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    webhookSecretPlatform:
      process.env.STRIPE_WEBHOOK_SECRET_PLATFORM ??
      process.env.STRIPE_WEBHOOK_SECRET,
    webhookSecretConnect:
      process.env.STRIPE_WEBHOOK_SECRET_CONNECT ??
      process.env.STRIPE_WEBHOOK_SECRET,
    enabled: process.env.STRIPE_ENABLED === 'true',
  },
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    authToken: process.env.TWILIO_AUTH_TOKEN,
    messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID,
    enabled: process.env.TWILIO_ENABLED === 'true',
  },
  openrouter: {
    apiKey: process.env.OPENROUTER_API_KEY,
    enabled: Boolean(process.env.OPENROUTER_API_KEY),
  },
  square: {
    /** Application ID (client_id) from Square Developer Console > OAuth */
    applicationId:
      process.env.SQUARE_APPLICATION_ID ?? process.env.SQUARE_APP_ID,
    /** Application Secret (client_secret) for OAuth code flow - never expose to client */
    applicationSecret:
      process.env.SQUARE_APPLICATION_SECRET ?? process.env.SQUARE_APP_SECRET,
    /** OAuth redirect URI - must match exactly what is registered in Square Developer Console */
    oauthRedirectUri: process.env.SQUARE_OAUTH_REDIRECT_URI,
    /** 'sandbox' | 'production' - determines OAuth and API base URLs */
    environment:
      (process.env.SQUARE_ENVIRONMENT ?? 'sandbox') === 'production'
        ? 'production'
        : 'sandbox',
    /** Legacy: app-level token (optional when using per-merchant OAuth tokens) */
    appToken: process.env.SQUARE_APP_TOKEN,
    url: process.env.SQUARE_URL,
    enabled: process.env.SQUARE_ENABLED === 'true',
  },
  qdrant: {
    url: process.env.QDRANT_URL,
    apiKey: process.env.QDRANT_API_KEY,
    authMode: process.env.QDRANT_AUTH_MODE,
    collectionName: process.env.QDRANT_COLLECTION_NAME,
    embeddingDimension: process.env.QDRANT_EMBEDDING_DIMENSION,
    distance: process.env.QDRANT_DISTANCE,
    timeoutMs: process.env.QDRANT_TIMEOUT_MS,
    maxConnections: process.env.QDRANT_MAX_CONNECTIONS,
    enabled: process.env.QDRANT_ENABLED === 'true',
  },
}));
