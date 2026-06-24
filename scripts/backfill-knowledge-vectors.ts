import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AppModule } from '../src/app.module';
import {
  KnowledgeBaseItem,
  KnowledgeBaseItemDocument,
} from '../src/modules/ai/schemas/knowledge-base-item.schema';
import { KnowledgeVectorService } from '../src/modules/ai/vector-style/knowledge-vector.service';

type CliArgs = {
  execute: boolean;
  businessId?: string;
};

const ALLOWED_ENV_MARKERS = ['staging', 'stg', 'lucien_stg'];

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'warn', 'error'],
  });

  try {
    const configService = app.get(ConfigService);
    assertStagingOnly(configService);
    const model = app.get<Model<KnowledgeBaseItemDocument>>(
      getModelToken(KnowledgeBaseItem.name),
    );
    const knowledgeVectorService = app.get(KnowledgeVectorService);

    const query: Record<string, unknown> = {};
    if (args.businessId) {
      query.business = new Types.ObjectId(args.businessId);
    }

    const items = await model
      .find(query)
      .select('business type title content tags isActive createdAt updatedAt')
      .sort({ business: 1, createdAt: 1 })
      .exec();

    console.log(
      `Knowledge vector backfill: ${items.length} item(s), env=${currentEnv(configService)}, mode=${
        args.execute ? 'execute' : 'dry-run'
      }`,
    );

    let synced = 0;
    let skipped = 0;
    let failed = 0;

    for (const item of items) {
      const businessId = toObjectId(item.business);
      if (!businessId) {
        skipped += 1;
        console.warn(`Skipping item ${item._id}: invalid business id`);
        continue;
      }

      if (!args.execute) {
        synced += 1;
        console.log(
          `[dry-run] ${item._id} business=${businessId.toString()} type=${item.type} active=${item.isActive} title="${item.title}"`,
        );
        continue;
      }

      try {
        await knowledgeVectorService.upsertKnowledgeItem(businessId, item);
        synced += 1;
        console.log(
          `synced ${item._id} business=${businessId.toString()} type=${item.type} active=${item.isActive}`,
        );
      } catch (err) {
        failed += 1;
        console.error(
          `failed ${item._id}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    console.log(
      `Knowledge vector backfill complete: synced=${synced} skipped=${skipped} failed=${failed}`,
    );

    if (!args.execute) {
      console.log('Dry-run only. Re-run with --execute to write to Qdrant.');
    }

    if (failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    await app.close();
  }
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { execute: false };
  for (const arg of argv) {
    if (arg === '--execute') {
      args.execute = true;
      continue;
    }
    if (arg.startsWith('--businessId=')) {
      args.businessId = arg.slice('--businessId='.length).trim();
    }
  }
  return args;
}

function assertStagingOnly(configService: ConfigService): void {
  if (!isStagingTarget(configService)) {
    throw new Error(
      `Refusing to backfill knowledge vectors outside staging. Current env: ${currentEnv(configService) || '<empty>'}`,
    );
  }
}

function isStagingTarget(configService: ConfigService): boolean {
  const env = currentEnv(configService);
  if (ALLOWED_ENV_MARKERS.includes(env)) {
    return true;
  }

  return [
    configService.get<string>('DATABASE_URL'),
    configService.get<string>('QDRANT_COLLECTION_NAME'),
    configService.get<string>('integrations.qdrant.collectionName'),
  ].some((value) => containsAllowedMarker(value));
}

function containsAllowedMarker(value?: string): boolean {
  const normalized = value?.trim().toLowerCase();
  if (!normalized) return false;
  return ALLOWED_ENV_MARKERS.some((marker) => normalized.includes(marker));
}

function currentEnv(configService: ConfigService): string {
  return (
    configService.get<string>('APP_ENV')?.trim().toLowerCase() ||
    configService.get<string>('NODE_ENV')?.trim().toLowerCase() ||
    ''
  );
}

function toObjectId(value: unknown): Types.ObjectId | null {
  if (value instanceof Types.ObjectId) return value;
  const raw =
    value && typeof value === 'object' && 'toString' in value
      ? value.toString()
      : String(value ?? '');
  return Types.ObjectId.isValid(raw) ? new Types.ObjectId(raw) : null;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
