import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mongoose, { Schema, type Types } from 'mongoose';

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
    process.env[key] = normalizeEnvValue(rawValue);
  }
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return normalizeEnvValue(value);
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

function getCustomerIdArg(argv: string[]): string | undefined {
  return argv
    .slice(2)
    .map((value) => value.trim())
    .find((value) => value && value !== '--');
}

type CustomerDb = {
  _id: Types.ObjectId;
  business: Types.ObjectId;
  name: string;
};

type ConversationDb = {
  _id: Types.ObjectId;
  business: Types.ObjectId;
  customer: Types.ObjectId;
  aiState?: Record<string, unknown>;
};

type MessageDb = {
  _id: Types.ObjectId;
  conversation: Types.ObjectId;
};

const CustomerSchema = new Schema<CustomerDb>(
  {
    business: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    name: { type: String, required: true },
  },
  { collection: 'customers', strict: false },
);

const ConversationSchema = new Schema<ConversationDb>(
  {
    business: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    aiState: { type: Schema.Types.Mixed },
  },
  { collection: 'conversations', strict: false },
);

const MessageSchema = new Schema<MessageDb>(
  {
    conversation: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
    },
  },
  { collection: 'messages', strict: false },
);

const CustomerModel = mongoose.model<CustomerDb>('Customer', CustomerSchema);
const ConversationModel = mongoose.model<ConversationDb>(
  'Conversation',
  ConversationSchema,
);
const MessageModel = mongoose.model<MessageDb>('Message', MessageSchema);

async function main() {
  process.env.NODE_ENV = process.env.NODE_ENV || 'development';
  loadEnvironmentFromFile();

  const databaseUrl = requireEnv('DATABASE_URL');
  const customerIdArg = getCustomerIdArg(process.argv);

  if (!customerIdArg) {
    throw new Error('Usage: pnpm ai:reset-conversation -- <customerId>');
  }

  if (!mongoose.Types.ObjectId.isValid(customerIdArg)) {
    throw new Error(`Invalid customerId: ${customerIdArg}`);
  }

  await mongoose.connect(databaseUrl);

  const customerId = new mongoose.Types.ObjectId(customerIdArg);
  const customer = await CustomerModel.findById(customerId)
    .select('_id business name')
    .lean()
    .exec();

  if (!customer) {
    throw new Error(`Customer not found: ${customerIdArg}`);
  }

  const conversation = await ConversationModel.findOne({
    business: customer.business,
    customer: customer._id,
  })
    .select('_id business customer')
    .lean()
    .exec();

  if (!conversation) {
    console.log(
      JSON.stringify(
        {
          customerId: customerIdArg,
          customerName: customer.name,
          deleted: 0,
          resetAiState: false,
          message: 'No conversation found for this customer.',
        },
        null,
        2,
      ),
    );
    await mongoose.disconnect();
    return;
  }

  const deleteResult = await MessageModel.deleteMany({
    conversation: conversation._id,
  }).exec();

  await ConversationModel.updateOne(
    { _id: conversation._id },
    { $unset: { aiState: 1 } },
    { strict: false },
  ).exec();

  console.log(
    JSON.stringify(
      {
        customerId: customerIdArg,
        customerName: customer.name,
        businessId: customer.business.toString(),
        conversationId: conversation._id.toString(),
        deleted: deleteResult.deletedCount ?? 0,
        resetAiState: true,
      },
      null,
      2,
    ),
  );

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(
    error instanceof Error ? error.message : 'Failed to reset conversation',
  );

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  process.exit(1);
});
