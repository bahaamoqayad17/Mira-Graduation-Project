import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mongoose from 'mongoose';
import { User, UserSchema, type UserDocument } from '../src/modules/users/schemas/user.schema';

type CliOptions = {
  email: string;
  password: string;
  name: string;
  mobileNumber: string;
};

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

function loadDatabaseUrlFromEnvFiles(): void {
  const envFileCandidates = [
    resolve(process.cwd(), '.env.development'),
    resolve(process.cwd(), '.env.production'),
    resolve(process.cwd(), '.env'),
  ];

  for (const envFilePath of envFileCandidates) {
    if (!existsSync(envFilePath)) {
      continue;
    }

    const content = readFileSync(envFilePath, 'utf8');
    const lines = content.split(/\r?\n/);

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) {
        continue;
      }

      const separatorIndex = trimmed.indexOf('=');
      if (separatorIndex === -1) {
        continue;
      }

      const key = trimmed.slice(0, separatorIndex).trim();
      const rawValue = trimmed.slice(separatorIndex + 1);
      if (key !== 'DATABASE_URL' || process.env.DATABASE_URL) {
        continue;
      }

      process.env.DATABASE_URL = normalizeEnvValue(rawValue);
      return;
    }
  }
}

function requireDatabaseUrl(): string {
  loadDatabaseUrlFromEnvFiles();
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is missing from the environment files.');
  }

  return databaseUrl;
}

function parseArgs(argv: string[]): CliOptions {
  const values = new Map<string, string>();
  const args = argv.slice(2);

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (!arg.startsWith('--')) {
      continue;
    }

    const key = arg.slice(2);
    const next = args[index + 1];
    if (!next || next.startsWith('--')) {
      continue;
    }

    values.set(key, next);
    index += 1;
  }

  return {
    email: (values.get('email') || 'admin@lucienfaber.ai').trim().toLowerCase(),
    password: values.get('password') || '123456789',
    name: values.get('name') || 'Lucien Admin',
    mobileNumber: values.get('mobile') || '+10000000000',
  };
}

async function main() {
  const options = parseArgs(process.argv);
  const databaseUrl = requireDatabaseUrl();

  await mongoose.connect(databaseUrl);

  try {
    const UserModel =
      (mongoose.models[User.name] as mongoose.Model<UserDocument> | undefined) ||
      mongoose.model<UserDocument>(User.name, UserSchema);

    const existingUser = await UserModel.findOne({ email: options.email })
      .select('+password')
      .exec();

    if (existingUser) {
      existingUser.name = options.name;
      existingUser.mobile_number = options.mobileNumber;
      existingUser.role = 'admin';
      existingUser.status = 'active';
      existingUser.isEmailVerified = true;
      existingUser.password = options.password;
      await existingUser.save();

      console.log(
        JSON.stringify(
          {
            action: 'updated',
            id: existingUser._id.toString(),
            email: existingUser.email,
            role: existingUser.role,
            status: existingUser.status,
          },
          null,
          2,
        ),
      );
      return;
    }

    const createdUser = await UserModel.create({
      name: options.name,
      mobile_number: options.mobileNumber,
      email: options.email,
      role: 'admin',
      password: options.password,
      isEmailVerified: true,
      status: 'active',
    });

    console.log(
      JSON.stringify(
        {
          action: 'created',
          id: createdUser._id.toString(),
          email: createdUser.email,
          role: createdUser.role,
          status: createdUser.status,
        },
        null,
        2,
      ),
    );
  } finally {
    await mongoose.disconnect();
  }
}

main().catch(async (error) => {
  console.error(
    error instanceof Error ? error.message : 'Failed to create admin user',
  );

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  process.exit(1);
});
