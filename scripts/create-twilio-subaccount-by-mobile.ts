import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mongoose, { Schema, type Types } from 'mongoose';
import twilio from 'twilio';
import {
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js';

/* ============================================================
   ENV LOADER
============================================================ */

function loadEnvironmentFromFile(): void {
  const nodeEnv = (process.env.NODE_ENV || 'development').trim();
  const envFilePath = resolve(process.cwd(), `.env.${nodeEnv}`);

  if (!existsSync(envFilePath)) return;

  const content = readFileSync(envFilePath, 'utf8');
  const lines = content.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex === -1) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    const rawValue = trimmed.slice(separatorIndex + 1);

    if (!key || process.env[key] !== undefined) continue;
    process.env[key] = rawValue.trim();
  }
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

/* ============================================================
   DB TYPES
============================================================ */

type BusinessDb = {
  _id: Types.ObjectId;
  owner: Types.ObjectId;
  name: string;
  mobile_number: string;
  twilio?: {
    sid?: string;
    authToken?: string;
    mobileNumber?: string;
    messagingServiceSid?: string;
    provisionStatus?: 'pending' | 'provisioning' | 'ready' | 'failed';
    provisionError?: string;
  };
};

type UserDb = {
  _id: Types.ObjectId;
  name?: string;
};

const BusinessSchema = new Schema<BusinessDb>(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    mobile_number: { type: String, required: true },
    twilio: {
      sid: String,
      authToken: String,
      mobileNumber: String,
      messagingServiceSid: String,
      provisionStatus: String,
      provisionError: String,
    },
  },
  { collection: 'businesses', strict: false },
);

const UserSchema = new Schema<UserDb>(
  { name: String },
  { collection: 'users', strict: false },
);

const BusinessModel = mongoose.model<BusinessDb>('Business', BusinessSchema);
const UserModel = mongoose.model<UserDb>('User', UserSchema);

/* ============================================================
   PHONE PARSER
============================================================ */

function parseMobileNumberMetadata(mobileNumber: string): {
  e164: string;
  countryCode: string;
} {
  const parsed = parsePhoneNumberFromString(mobileNumber);

  if (!parsed || !parsed.isValid()) {
    throw new Error(
      `Invalid mobile_number "${mobileNumber}". Use E.164 format.`,
    );
  }

  return {
    e164: parsed.number,
    countryCode: parsed.country!,
  };
}

/* ============================================================
   MAIN PROVISIONING FLOW
============================================================ */

async function main() {
  process.env.NODE_ENV = process.env.NODE_ENV || 'development';
  loadEnvironmentFromFile();

  const databaseUrl = requireEnv('DATABASE_URL');
  const accountSid = requireEnv('TWILIO_ACCOUNT_SID');
  const authToken = requireEnv('TWILIO_AUTH_TOKEN');
  const smsWebhook = requireEnv('TWILIO_SMS_WEBHOOK_URL');
  const voiceWebhook = requireEnv('TWILIO_VOICE_WEBHOOK_URL');

  await mongoose.connect(databaseUrl);

  const masterTwilioClient = twilio(accountSid, authToken);

  const business = await BusinessModel.findOne({});
  if (!business) throw new Error('No business found');

  const owner = await UserModel.findById(business.owner).select('name').lean();

  const ownerName = owner?.name || 'Owner';
  const friendlyName = `${business.name} - ${ownerName}`;

  const parsedBusinessMobile = parseMobileNumberMetadata(
    business.mobile_number,
  );

  console.log('🚀 Starting full Twilio provisioning...');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  /* ----------------------------------------------------------
     1️⃣ Create Subaccount
  ---------------------------------------------------------- */

  const subAccount = await masterTwilioClient.api.v2010.accounts.create({
    friendlyName,
  });

  console.log('✅ Subaccount created:', subAccount.sid);

  const subClient = twilio(subAccount.sid, subAccount.authToken as string);

  /* ----------------------------------------------------------
     2️⃣ Purchase Phone Number (NO smsUrl here)
  ---------------------------------------------------------- */

  const purchasedNumber = await subClient.incomingPhoneNumbers.create({
    phoneNumber: parsedBusinessMobile.e164,
    friendlyName: 'Lucien AI Line',
  });

  console.log('✅ Phone number purchased:', purchasedNumber.phoneNumber);

  /* ----------------------------------------------------------
     3️⃣ Create Messaging Service
  ---------------------------------------------------------- */

  const messagingService = await subClient.messaging.v1.services.create({
    friendlyName: `${friendlyName} Messaging Service`,
  });

  console.log('✅ Messaging Service created:', messagingService.sid);

  /* ----------------------------------------------------------
     4️⃣ Attach Number To Messaging Service
  ---------------------------------------------------------- */

  await subClient.messaging.v1
    .services(messagingService.sid)
    .phoneNumbers.create({
      phoneNumberSid: purchasedNumber.sid,
    });

  console.log('✅ Number attached to Messaging Service');

  /* ----------------------------------------------------------
     5️⃣ Configure Messaging Webhook (SERVICE LEVEL)
  ---------------------------------------------------------- */

  await subClient.messaging.v1.services(messagingService.sid).update({
    inboundRequestUrl: smsWebhook,
    inboundMethod: 'POST',
  });

  console.log('✅ Messaging webhook configured');

  /* ----------------------------------------------------------
     6️⃣ Configure Voice Webhook (NUMBER LEVEL)
  ---------------------------------------------------------- */

  await subClient.incomingPhoneNumbers(purchasedNumber.sid).update({
    voiceUrl: voiceWebhook,
    voiceMethod: 'POST',
  });

  console.log('✅ Voice webhook configured');

  /* ----------------------------------------------------------
     7️⃣ Save Everything To DB
  ---------------------------------------------------------- */

  business.twilio = {
    sid: subAccount.sid,
    authToken: subAccount.authToken,
    mobileNumber: purchasedNumber.phoneNumber,
    messagingServiceSid: messagingService.sid,
    provisionStatus: 'ready',
    provisionError: '',
  };

  await business.save();

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🎉 FULL TWILIO SETUP COMPLETE');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Subaccount SID:', subAccount.sid);
  console.log('Messaging Service SID:', messagingService.sid);
  console.log('Phone Number:', purchasedNumber.phoneNumber);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('❌ Provisioning failed:', err.message);
  process.exit(1);
});
