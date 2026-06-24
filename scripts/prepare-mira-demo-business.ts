import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as bcrypt from 'bcryptjs';
import mongoose, { Schema, type Types } from 'mongoose';
import {
  MIRA_DEMO_BUSINESS_ID,
  MIRA_DEMO_DEFAULT_MAX_CONFIRMED_BOOKINGS_PER_CUSTOMER,
  MIRA_DEMO_DEFAULT_MAX_MESSAGES_PER_CUSTOMER,
} from '../src/shared/constants/mira-demo.constants';

type CliOptions = {
  phone?: string;
  businessName: string;
  ownerEmail: string;
  ownerPhone: string;
  businessEmail: string;
  businessPhone: string;
  timezone: string;
  currency: string;
  resetServices: boolean;
  deploymentEnv?: 'dev' | 'stg' | 'prod';
};

type DeploymentEnv = 'dev' | 'stg' | 'prod';

type DeploymentEnvConfig = {
  deploymentEnv: DeploymentEnv;
  databaseUrl: string;
  messagingServiceSid: string;
};

type TwilioCredentials = {
  accountSid: string;
  authToken: string;
};

const DEPLOYMENT_ENV_CONFIGS: Record<DeploymentEnv, DeploymentEnvConfig> = {
  dev: {
    deploymentEnv: 'dev',
    databaseUrl:
      'mongodb://lucien-ai:FESJxZobx-EaUg1J_qQcNuMpRYi4SPFU@127.0.0.1:27018/lucien_dev?authSource=admin',
    messagingServiceSid: 'MG6087d78b7f76e11f33f0c0d9dfc016fa',
  },
  stg: {
    deploymentEnv: 'stg',
    databaseUrl:
      'mongodb://lucien-ai:FESJxZobx-EaUg1J_qQcNuMpRYi4SPFU@127.0.0.1:27018/lucien_stg?authSource=admin',
    messagingServiceSid: 'MG7973fc4faa82d55e51db65498a33f3ad',
  },
  prod: {
    deploymentEnv: 'prod',
    databaseUrl:
      'mongodb://lucien-ai:FESJxZobx-EaUg1J_qQcNuMpRYi4SPFU@127.0.0.1:27018/lucien_prod?authSource=admin',
    messagingServiceSid: 'MG9fac6cce3247480b730971cc2a51aab2',
  },
};

type UserDb = {
  _id: Types.ObjectId;
  name: string;
  mobile_number: string;
  email: string;
  role: string;
  password: string;
  isEmailVerified: boolean;
  status: string;
};

type BusinessDb = {
  _id: Types.ObjectId;
  owner: Types.ObjectId;
  name: string;
  email: string;
  mobile_number: string;
  description?: string;
  business_type: string;
  timezone: string;
  currency: string;
  status: string;
  isActive: boolean;
  calendar_provider: string;
  address?: Record<string, string>;
  isDemo?: boolean;
  twilio?: {
    sid?: string;
    authToken?: string;
    mobileNumber?: string;
    messagingServiceSid?: string;
    provisionStatus?: string;
  };
  demoConfig?: Record<string, unknown>;
};

type CategoryDb = {
  _id: Types.ObjectId;
  business: Types.ObjectId;
  name: string;
  description?: string;
};

type ServiceDb = {
  _id: Types.ObjectId;
  business: Types.ObjectId;
  category?: Types.ObjectId;
  name: string;
  description?: string;
  durationMins: number;
  price: number;
  currency: string;
  bufferBeforeMins: number;
  bufferAfterMins: number;
  isActive: boolean;
};

type MemberDb = {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  business: Types.ObjectId;
  role: string;
  status: string;
  isBookableProvider: boolean;
  providerDisplayName: string;
  serviceIds: Types.ObjectId[];
  bookingPriority: number;
};

function loadTwilioCredentialsFromEnvFiles(): void {
  const envFileCandidates = [
    resolve(process.cwd(), '.env.development'),
    resolve(process.cwd(), '.env.production'),
  ];

  for (const envFilePath of envFileCandidates) {
    if (!existsSync(envFilePath)) continue;

    const content = readFileSync(envFilePath, 'utf8');
    const lines = content.split(/\r?\n/);

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;

      const separatorIndex = trimmed.indexOf('=');
      if (separatorIndex === -1) continue;

      const key = trimmed.slice(0, separatorIndex).trim();
      const rawValue = trimmed.slice(separatorIndex + 1);

      if (key !== 'TWILIO_ACCOUNT_SID' && key !== 'TWILIO_AUTH_TOKEN') {
        continue;
      }

      if (!key || process.env[key] !== undefined) continue;
      process.env[key] = normalizeEnvValue(rawValue);
    }

    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      return;
    }
  }
}

function normalizeEnvValue(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }

  return trimmed;
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return normalizeEnvValue(value);
}

function parseArgs(argv: string[]): CliOptions {
  const args = argv.slice(2);
  const values = new Map<string, string>();
  const flags = new Set<string>();

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (!arg.startsWith('--')) continue;

    const key = arg.slice(2);
    const next = args[index + 1];

    if (!next || next.startsWith('--')) {
      flags.add(key);
      continue;
    }

    values.set(key, next);
    index += 1;
  }

  const phone = values.get('phone') || '+18482665994';
  const deploymentEnv = resolveDeploymentEnv(values.get('deployment-env'));

  return {
    phone: phone?.trim(),
    businessName: values.get('business-name') || 'Mira Demo Studio',
    ownerEmail: values.get('owner-email') || 'lucien@lucienfaber.ai',
    ownerPhone: values.get('owner-phone') || '+15550001000',
    businessEmail: values.get('business-email') || 'lucien@lucienfaber.ai',
    businessPhone: values.get('business-phone') || phone || '+18482665994',
    timezone: values.get('timezone') || 'America/New_York',
    currency: values.get('currency') || 'USD',
    resetServices: flags.has('reset-services'),
    deploymentEnv,
  };
}

function resolveDeploymentEnv(value?: string): DeploymentEnv | undefined {
  if (!value?.trim()) return undefined;
  const normalized = value.trim().toLowerCase();

  if (normalized === 'production' || normalized === 'prod') return 'prod';
  if (
    normalized === 'staging' ||
    normalized === 'stage' ||
    normalized === 'stg'
  ) {
    return 'stg';
  }
  return 'dev';
}

function resolveTargetEnvironments(
  requestedEnv?: DeploymentEnv,
): DeploymentEnvConfig[] {
  if (requestedEnv) {
    return [DEPLOYMENT_ENV_CONFIGS[requestedEnv]];
  }

  return [
    DEPLOYMENT_ENV_CONFIGS.dev,
    DEPLOYMENT_ENV_CONFIGS.stg,
    DEPLOYMENT_ENV_CONFIGS.prod,
  ];
}

const UserSchema = new Schema<UserDb>(
  {
    name: String,
    mobile_number: String,
    email: String,
    role: String,
    password: String,
    isEmailVerified: Boolean,
    status: String,
  },
  { collection: 'users', strict: false, timestamps: true },
);

const BusinessSchema = new Schema<BusinessDb>(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: String,
    email: String,
    mobile_number: String,
    description: String,
    business_type: String,
    timezone: String,
    currency: String,
    status: String,
    isActive: Boolean,
    calendar_provider: String,
    address: Schema.Types.Mixed,
    isDemo: Boolean,
    demoConfig: Schema.Types.Mixed,
  },
  { collection: 'businesses', strict: false, timestamps: true },
);

const BusinessChannelSchema = new Schema(
  {
    business: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    type: String,
    provider: String,
    phoneNumber: String,
    providerSid: String,
    status: String,
  },
  { collection: 'businesschannels', strict: false, timestamps: true },
);

const BusinessHoursSchema = new Schema(
  {
    business: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    weekly: Schema.Types.Mixed,
  },
  { collection: 'businesshours', strict: false, timestamps: true },
);

const AISettingsSchema = new Schema(
  {
    business: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    greetingMessage: String,
    fallbackMessage: String,
    tone: String,
    responseLength: String,
    useEmojis: Boolean,
    alwaysGreetByName: Boolean,
    askForPaymentBeforeConfirm: Boolean,
    customPrompt: String,
  },
  { collection: 'aisettings', strict: false, timestamps: true },
);

const CategorySchema = new Schema<CategoryDb>(
  {
    business: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    name: String,
    description: String,
  },
  { collection: 'categories', strict: false, timestamps: true },
);

const ServiceSchema = new Schema<ServiceDb>(
  {
    business: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category' },
    name: String,
    description: String,
    durationMins: Number,
    price: Number,
    currency: String,
    bufferBeforeMins: Number,
    bufferAfterMins: Number,
    isActive: Boolean,
  },
  { collection: 'services', strict: false, timestamps: true },
);

const MemberSchema = new Schema<MemberDb>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    business: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    role: String,
    status: String,
    isBookableProvider: Boolean,
    providerDisplayName: String,
    serviceIds: [{ type: Schema.Types.ObjectId, ref: 'Service' }],
    bookingPriority: Number,
  },
  { collection: 'members', strict: false, timestamps: true },
);

const StaffAvailabilitySchema = new Schema(
  {
    provider: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    weekly: Schema.Types.Mixed,
  },
  { collection: 'staffavailabilities', strict: false, timestamps: true },
);

const KnowledgeBaseItemSchema = new Schema(
  {
    business: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    type: String,
    title: String,
    content: String,
    tags: [String],
    isActive: Boolean,
  },
  { collection: 'knowledgebaseitems', strict: false, timestamps: true },
);

const UserModel = mongoose.model<UserDb>('DemoSeedUser', UserSchema);
const BusinessModel = mongoose.model<BusinessDb>(
  'DemoSeedBusiness',
  BusinessSchema,
);
const BusinessChannelModel = mongoose.model(
  'DemoSeedBusinessChannel',
  BusinessChannelSchema,
);
const BusinessHoursModel = mongoose.model(
  'DemoSeedBusinessHours',
  BusinessHoursSchema,
);
const AISettingsModel = mongoose.model('DemoSeedAISettings', AISettingsSchema);
const CategoryModel = mongoose.model<CategoryDb>(
  'DemoSeedCategory',
  CategorySchema,
);
const ServiceModel = mongoose.model<ServiceDb>(
  'DemoSeedService',
  ServiceSchema,
);
const MemberModel = mongoose.model<MemberDb>('DemoSeedMember', MemberSchema);
const StaffAvailabilityModel = mongoose.model(
  'DemoSeedStaffAvailability',
  StaffAvailabilitySchema,
);
const KnowledgeBaseItemModel = mongoose.model(
  'DemoSeedKnowledgeBaseItem',
  KnowledgeBaseItemSchema,
);

const businessHoursWeekly = [
  { day: 0, enabled: false, open: '10:00', close: '15:00', breaks: [] },
  { day: 1, enabled: true, open: '10:00', close: '18:00', breaks: [] },
  { day: 2, enabled: true, open: '10:00', close: '18:00', breaks: [] },
  { day: 3, enabled: true, open: '10:00', close: '18:00', breaks: [] },
  { day: 4, enabled: true, open: '10:00', close: '18:00', breaks: [] },
  { day: 5, enabled: true, open: '10:00', close: '18:00', breaks: [] },
  { day: 6, enabled: true, open: '10:00', close: '15:00', breaks: [] },
];

const staffAvailabilityWeekly = [
  {
    day: 'sunday',
    enabled: false,
    startTime: '10:00',
    endTime: '15:00',
    breaks: [],
  },
  {
    day: 'monday',
    enabled: true,
    startTime: '10:00',
    endTime: '18:00',
    breaks: [{ label: 'Lunch', startTime: '13:00', endTime: '13:30' }],
  },
  {
    day: 'tuesday',
    enabled: true,
    startTime: '10:00',
    endTime: '18:00',
    breaks: [{ label: 'Lunch', startTime: '13:00', endTime: '13:30' }],
  },
  {
    day: 'wednesday',
    enabled: true,
    startTime: '10:00',
    endTime: '18:00',
    breaks: [{ label: 'Lunch', startTime: '13:00', endTime: '13:30' }],
  },
  {
    day: 'thursday',
    enabled: true,
    startTime: '10:00',
    endTime: '18:00',
    breaks: [{ label: 'Lunch', startTime: '13:00', endTime: '13:30' }],
  },
  {
    day: 'friday',
    enabled: true,
    startTime: '10:00',
    endTime: '18:00',
    breaks: [{ label: 'Lunch', startTime: '13:00', endTime: '13:30' }],
  },
  {
    day: 'saturday',
    enabled: true,
    startTime: '10:00',
    endTime: '15:00',
    breaks: [],
  },
];

const categories = [
  {
    name: 'Hair & Barbering',
    description: 'Demo haircut, beard, and grooming services.',
  },
  {
    name: 'Wellness',
    description: 'Demo wellness and skincare services.',
  },
];

const services = [
  {
    category: 'Hair & Barbering',
    name: 'Signature Haircut',
    description:
      'A complete demo haircut service with consultation, wash, cut, and styling.',
    durationMins: 30,
    price: 35,
  },
  {
    category: 'Hair & Barbering',
    name: 'Beard Trim',
    description:
      'A detailed demo beard trim and shape-up service with clean finishing.',
    durationMins: 20,
    price: 20,
  },
  {
    category: 'Wellness',
    name: 'Refresh Facial',
    description:
      'A gentle demo facial for cleansing, hydration, and a refreshed look.',
    durationMins: 45,
    price: 60,
  },
  {
    category: 'Wellness',
    name: 'Relax Massage',
    description:
      'A relaxing demo massage focused on general wellness and stress relief.',
    durationMins: 60,
    price: 90,
  },
];

const providers = [
  {
    name: 'Maya Carter',
    email: 'maya.demo@lucien.ai',
    mobile_number: '+15550002001',
    displayName: 'Maya',
    bookingPriority: 10,
    serviceNames: ['Signature Haircut', 'Refresh Facial', 'Relax Massage'],
  },
  {
    name: 'Alex Morgan',
    email: 'alex.demo@lucien.ai',
    mobile_number: '+15550002002',
    displayName: 'Alex',
    bookingPriority: 20,
    serviceNames: ['Signature Haircut', 'Beard Trim'],
  },
  {
    name: 'Sam Rivera',
    email: 'sam.demo@lucien.ai',
    mobile_number: '+15550002003',
    displayName: 'Sam',
    bookingPriority: 30,
    serviceNames: ['Beard Trim', 'Refresh Facial', 'Relax Massage'],
  },
];

const knowledgeBaseItems = [
  {
    type: 'faq',
    title: 'Demo environment',
    content:
      'This is the public Mira demo studio. Bookings created here are test bookings used to show how Mira works. No real payment is collected and no real appointment is held.',
    tags: ['demo', 'testing', 'booking'],
  },
  {
    type: 'policy',
    title: 'Demo booking limit',
    content:
      'Each phone number can complete up to four confirmed demo bookings. After that, Mira should explain the public demo limit and offer to help the guest learn how Mira can work for their own business.',
    tags: ['demo', 'limit'],
  },
  {
    type: 'policy',
    title: 'Payments',
    content:
      'The demo studio does not collect real payment. In production, Mira can ask for deposits or payments before confirming appointments when the business enables that setting.',
    tags: ['payment', 'demo'],
  },
  {
    type: 'faq',
    title: 'Languages',
    content:
      'Mira should reply in the guest language when possible. The demo supports English, Arabic, Spanish, and other languages through automatic language handling.',
    tags: ['language', 'multilingual'],
  },
  {
    type: 'custom',
    title: 'Location and parking',
    content:
      'Mira Demo Studio is a fictional demo location. For realistic testing, tell guests there is street parking nearby and that they should arrive five minutes early.',
    tags: ['location', 'parking'],
  },
];

async function upsertUser(input: {
  name: string;
  email: string;
  mobile_number: string;
  role: string;
}): Promise<UserDb> {
  const email = input.email.toLowerCase();
  const existing = await UserModel.findOne({ email }).exec();

  if (existing) {
    existing.name = input.name;
    existing.mobile_number = input.mobile_number;
    existing.role = input.role;
    existing.status = 'active';
    existing.isEmailVerified = true;
    await existing.save();
    return existing.toObject() as UserDb;
  }

  const password = await bcrypt.hash('DemoOwner123!', 12);
  const created = await UserModel.create({
    name: input.name,
    email,
    mobile_number: input.mobile_number,
    role: input.role,
    password,
    isEmailVerified: true,
    status: 'active',
  });

  return created.toObject() as UserDb;
}

async function seedDemoBusinessForEnvironment(
  options: CliOptions,
  envConfig: DeploymentEnvConfig,
  twilioCredentials: TwilioCredentials,
) {
  const demoBusinessObjectId = new mongoose.Types.ObjectId(
    MIRA_DEMO_BUSINESS_ID,
  );

  await mongoose.connect(envConfig.databaseUrl);

  const owner = await upsertUser({
    name: 'Mira Demo Owner',
    email: options.ownerEmail,
    mobile_number: options.ownerPhone,
    role: 'owner',
  });

  const conflictingBusiness = await BusinessModel.findOne({
    email: options.businessEmail.toLowerCase(),
    _id: { $ne: demoBusinessObjectId },
  })
    .select('_id email')
    .lean()
    .exec();

  if (conflictingBusiness) {
    throw new Error(
      `Demo business email ${options.businessEmail.toLowerCase()} is already used by business ${conflictingBusiness._id.toString()}. Remove or rename that record before seeding the static demo business ID ${MIRA_DEMO_BUSINESS_ID}.`,
    );
  }

  const business = await BusinessModel.findOneAndUpdate(
    { _id: demoBusinessObjectId },
    {
      $setOnInsert: {
        _id: demoBusinessObjectId,
      },
      $set: {
        owner: owner._id,
        name: options.businessName,
        email: options.businessEmail.toLowerCase(),
        mobile_number: options.businessPhone,
        description:
          'A real Lucien AI demo business used by the public Mira testing number.',
        business_type: 'salon_and_wellness',
        timezone: options.timezone,
        currency: options.currency,
        status: 'active',
        isActive: true,
        calendar_provider: 'native',
        address: {
          street: '100 Demo Avenue',
          city: 'New York',
          state: 'NY',
          zip: '10001',
          country: 'US',
        },
        isDemo: true,
        twilio: {
          sid: twilioCredentials.accountSid,
          authToken: twilioCredentials.authToken,
          mobileNumber: options.phone,
          messagingServiceSid: envConfig.messagingServiceSid,
          provisionStatus: 'ready',
        },
        demoConfig: {
          type: 'landing_test',
          maxConfirmedBookingsPerCustomer:
            MIRA_DEMO_DEFAULT_MAX_CONFIRMED_BOOKINGS_PER_CUSTOMER,
          maxActiveBookingsPerCustomer: 1,
          maxConversationsPerCustomerPerMonth: 10,
          maxMessagesPerCustomer: MIRA_DEMO_DEFAULT_MAX_MESSAGES_PER_CUSTOMER,
        },
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  ).exec();

  if (!business) {
    throw new Error('Failed to create or update demo business.');
  }

  await MemberModel.findOneAndUpdate(
    { user: owner._id, business: business._id },
    {
      $set: {
        user: owner._id,
        business: business._id,
        role: 'owner',
        status: 'active',
        isBookableProvider: false,
        providerDisplayName: 'Demo Owner',
        serviceIds: [],
        bookingPriority: 100,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).exec();

  let channelId: string | null = null;
  if (options.phone) {
    const channel = await BusinessChannelModel.findOneAndUpdate(
      { phoneNumber: options.phone },
      {
        $set: {
          business: business._id,
          type: 'sms',
          provider: 'twilio',
          phoneNumber: options.phone,
          providerSid: envConfig.messagingServiceSid,
          status: 'active',
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).exec();
    channelId = channel?._id.toString() ?? null;
  }

  await BusinessHoursModel.findOneAndUpdate(
    { business: business._id },
    { $set: { business: business._id, weekly: businessHoursWeekly } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).exec();

  await AISettingsModel.findOneAndUpdate(
    { business: business._id },
    {
      $set: {
        business: business._id,
        greetingMessage:
          'Hi, I am Mira. I can help you test booking, rescheduling, cancelling, and asking questions for this demo studio.',
        fallbackMessage:
          'I am sorry, I could not complete that in the demo. Could you rephrase it or try another booking request?',
        tone: 'friendly',
        responseLength: 'medium',
        useEmojis: false,
        alwaysGreetByName: true,
        askForPaymentBeforeConfirm: false,
        customPrompt:
          'This business is the public Mira demo studio. It should behave like a normal business for testing, but bookings are demo bookings. Do not request real payment. If the guest reaches demo limits, politely explain the public demo limit and offer to help them learn how Mira can work for their own business.',
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).exec();

  if (options.resetServices) {
    await ServiceModel.deleteMany({ business: business._id }).exec();
    await CategoryModel.deleteMany({ business: business._id }).exec();
  }

  const categoryByName = new Map<string, CategoryDb>();
  for (const category of categories) {
    const saved = await CategoryModel.findOneAndUpdate(
      { business: business._id, name: category.name },
      { $set: { business: business._id, ...category } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).exec();

    if (saved) categoryByName.set(saved.name, saved.toObject() as CategoryDb);
  }

  const serviceByName = new Map<string, ServiceDb>();
  for (const service of services) {
    const category = categoryByName.get(service.category);
    const saved = await ServiceModel.findOneAndUpdate(
      { business: business._id, name: service.name },
      {
        $set: {
          business: business._id,
          category: category?._id,
          name: service.name,
          description: service.description,
          durationMins: service.durationMins,
          price: service.price,
          currency: options.currency,
          bufferBeforeMins: 5,
          bufferAfterMins: 5,
          isActive: true,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).exec();

    if (saved) serviceByName.set(saved.name, saved.toObject() as ServiceDb);
  }

  const providerResults: Array<{
    name: string;
    userId: string;
    memberId: string;
  }> = [];
  for (const provider of providers) {
    const user = await upsertUser({
      name: provider.name,
      email: provider.email,
      mobile_number: provider.mobile_number,
      role: 'provider',
    });

    const serviceIds = provider.serviceNames
      .map((name) => serviceByName.get(name)?._id)
      .filter((id): id is Types.ObjectId => Boolean(id));

    const member = await MemberModel.findOneAndUpdate(
      { user: user._id, business: business._id },
      {
        $set: {
          user: user._id,
          business: business._id,
          role: 'staff',
          status: 'active',
          isBookableProvider: true,
          providerDisplayName: provider.displayName,
          serviceIds,
          bookingPriority: provider.bookingPriority,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).exec();

    await StaffAvailabilityModel.findOneAndUpdate(
      { provider: user._id },
      {
        $set: {
          provider: user._id,
          weekly: staffAvailabilityWeekly,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).exec();

    if (member) {
      providerResults.push({
        name: provider.displayName,
        userId: user._id.toString(),
        memberId: member._id.toString(),
      });
    }
  }

  await KnowledgeBaseItemModel.deleteMany({
    business: business._id,
    tags: 'demo',
  }).exec();

  await KnowledgeBaseItemModel.insertMany(
    knowledgeBaseItems.map((item) => ({
      business: business._id,
      ...item,
      isActive: true,
    })),
  );

  const result = {
    businessId: business._id.toString(),
    businessName: business.name,
    deploymentEnv: envConfig.deploymentEnv,
    ownerId: owner._id.toString(),
    ownerEmail: owner.email,
    channelId,
    phoneNumber: options.phone ?? null,
    providerUsers: providerResults,
    services: Array.from(serviceByName.values()).map((service) => ({
      id: service._id.toString(),
      name: service.name,
      durationMins: service.durationMins,
      price: service.price,
      currency: service.currency,
    })),
    nextEnv: {
      MIRA_TESTING_ENABLED: 'true',
      MIRA_TESTING_BUSINESS_ID: MIRA_DEMO_BUSINESS_ID,
      MIRA_TESTING_NUMBER: options.phone ?? '<set-after-you-attach-number>',
      MIRA_TESTING_TWILIO_MESSAGING_SERVICE_SID: envConfig.messagingServiceSid,
    },
    message: options.phone
      ? 'Demo business is ready and connected to the provided SMS channel number.'
      : 'Demo business is ready. No channel number was provided, so attach/change the BusinessChannel phone number before showing it on the landing page.',
  };

  await mongoose.disconnect();
  return result;
}

async function main() {
  loadTwilioCredentialsFromEnvFiles();

  const options = parseArgs(process.argv);
  const twilioCredentials: TwilioCredentials = {
    accountSid: requireEnv('TWILIO_ACCOUNT_SID'),
    authToken: requireEnv('TWILIO_AUTH_TOKEN'),
  };
  const targetEnvironments = resolveTargetEnvironments(options.deploymentEnv);
  const results: unknown[] = [];

  for (const envConfig of targetEnvironments) {
    results.push(
      await seedDemoBusinessForEnvironment(
        options,
        envConfig,
        twilioCredentials,
      ),
    );
  }

  console.log(JSON.stringify(results, null, 2));
}

main().catch(async (error) => {
  console.error(
    error instanceof Error
      ? error.message
      : 'Failed to prepare Mira demo business',
  );

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  process.exit(1);
});
