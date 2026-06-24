import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mongoose, { Schema, type Types } from 'mongoose';

type JsonRecord = Record<string, unknown>;

type SupportTicketDb = {
  _id: Types.ObjectId;
  business?: Types.ObjectId;
  title: string;
  description: string;
  issueType?: string;
  severity?: string;
  status?: string;
  tags?: string[];
  sourcePage?: string;
  context?: JsonRecord;
};

type SupportTicketMessageDb = {
  _id: Types.ObjectId;
  ticket: Types.ObjectId;
  business?: Types.ObjectId;
  senderType: string;
  senderUser?: Types.ObjectId;
  message: string;
  isInternal: boolean;
};

const UPDATE_FIELD_ARGS = new Map<string, string>([
  ['--title', 'title'],
  ['--description', 'description'],
  ['--issue-type', 'issueType'],
  ['--severity', 'severity'],
  ['--status', 'status'],
  ['--source-page', 'sourcePage'],
]);

const SupportTicketSchema = new Schema<SupportTicketDb>(
  {
    business: { type: Schema.Types.ObjectId, ref: 'Business' },
    title: { type: String },
    description: { type: String },
    issueType: { type: String },
    severity: { type: String },
    status: { type: String },
    tags: { type: [String], default: [] },
    sourcePage: { type: String },
    context: { type: Schema.Types.Mixed, default: {} },
  },
  { collection: 'supporttickets', strict: false, timestamps: true },
);

const SupportTicketMessageSchema = new Schema<SupportTicketMessageDb>(
  {
    ticket: {
      type: Schema.Types.ObjectId,
      ref: 'SupportTicket',
      required: true,
    },
    business: { type: Schema.Types.ObjectId, ref: 'Business' },
    senderType: { type: String, default: 'support' },
    senderUser: { type: Schema.Types.ObjectId, ref: 'User' },
    message: { type: String, required: true },
    isInternal: { type: Boolean, default: false },
  },
  { collection: 'supportticketmessages', strict: false, timestamps: true },
);

const SupportTicketModel = mongoose.model<SupportTicketDb>(
  'SupportTicket',
  SupportTicketSchema,
);
const SupportTicketMessageModel = mongoose.model<SupportTicketMessageDb>(
  'SupportTicketMessage',
  SupportTicketMessageSchema,
);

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

function loadEnvironmentFromFile(): void {
  const appEnv = process.env.APP_ENV?.trim();
  const nodeEnv = process.env.NODE_ENV?.trim() || 'development';
  const envFilePaths = appEnv
    ? [`.env.${appEnv}`, `.env.${nodeEnv}`, '.env']
    : [`.env.${nodeEnv}`, '.env'];

  for (const envFilePath of envFilePaths) {
    const absolutePath = resolve(process.cwd(), envFilePath);
    if (!existsSync(absolutePath)) continue;

    const content = readFileSync(absolutePath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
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
}

function getArgValue(name: string): string | undefined {
  const prefix = `${name}=`;
  return process.argv
    .slice(2)
    .find((arg) => arg.startsWith(prefix))
    ?.slice(prefix.length)
    .trim();
}

function hasFlag(name: string): boolean {
  return process.argv.slice(2).includes(name);
}

function requireValue(name: string, value?: string): string {
  if (!value?.trim()) {
    throw new Error(`Missing required value: ${name}`);
  }
  return value.trim();
}

function readTextArg(valueArg: string, fileArg: string): string | undefined {
  const value = getArgValue(valueArg);
  if (value !== undefined) return value;

  const filePath = getArgValue(fileArg);
  if (!filePath) return undefined;

  return readFileSync(resolve(process.cwd(), filePath), 'utf8').trim();
}

function parseTags(value?: string): string[] | undefined {
  if (!value) return undefined;

  try {
    const parsed = JSON.parse(value) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.map((tag) => String(tag).trim()).filter(Boolean);
    }
  } catch {
    // Fall back to comma-separated tags below.
  }

  return value
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function parseJsonObject(value?: string): JsonRecord | undefined {
  if (!value) return undefined;

  const parsed = JSON.parse(value) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Context must be a JSON object');
  }

  return parsed as JsonRecord;
}

function toObjectId(value?: string): Types.ObjectId | undefined {
  if (!value) return undefined;
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw new Error(`Invalid ObjectId: ${value}`);
  }
  return new mongoose.Types.ObjectId(value);
}

function buildUpdatePayload(): JsonRecord {
  const payload: JsonRecord = {};

  for (const [argName, fieldName] of UPDATE_FIELD_ARGS.entries()) {
    const value = getArgValue(argName);
    if (value !== undefined) {
      payload[fieldName] = value;
    }
  }

  const tags = parseTags(getArgValue('--tags'));
  if (tags) {
    payload.tags = tags;
  }

  const context = parseJsonObject(readTextArg('--context', '--context-file'));
  if (context) {
    payload.context = context;
  }

  return payload;
}

async function main(): Promise<void> {
  loadEnvironmentFromFile();

  const databaseUrl = requireValue('DATABASE_URL', process.env.DATABASE_URL);
  const ticketId = requireValue(
    '--ticket',
    getArgValue('--ticket') || getArgValue('--id'),
  );

  await mongoose.connect(databaseUrl);

  const ticket = await SupportTicketModel.findById(ticketId).exec();
  if (!ticket) {
    throw new Error(`Support ticket not found: ${ticketId}`);
  }

  const result: JsonRecord = { ticketId };
  const updatePayload = buildUpdatePayload();
  if (Object.keys(updatePayload).length > 0) {
    const updated = await SupportTicketModel.findByIdAndUpdate(
      ticket._id,
      { $set: updatePayload },
      { new: true },
    )
      .lean()
      .exec();
    result.ticket = updated;
  }

  const message = readTextArg('--message', '--message-file');
  if (message) {
    const createdMessage = await SupportTicketMessageModel.create({
      ticket: ticket._id,
      business: ticket.business,
      senderType: getArgValue('--sender') || 'support',
      senderUser: toObjectId(getArgValue('--sender-user')),
      message,
      isInternal: hasFlag('--internal'),
    });
    result.message = createdMessage.toObject();
  }

  if (Object.keys(result).length === 1) {
    throw new Error(
      'Nothing to do. Add --message, --message-file, --status, or update fields.',
    );
  }

  console.log(JSON.stringify(result, null, 2));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
