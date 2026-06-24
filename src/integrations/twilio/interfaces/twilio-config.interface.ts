/**
 * Twilio integration configuration interface
 */
export interface TwilioConfig {
  accountSid: string;
  authToken: string;
  phoneNumber?: string;
  webhookSecret?: string;
  enabled: boolean;
}

/**
 * Twilio sub-account creation response
 */
export interface TwilioSubAccount {
  accountSid: string;
  friendlyName: string;
  authToken: string;
  status: string;
  dateCreated: string;
  dateUpdated: string;
}
