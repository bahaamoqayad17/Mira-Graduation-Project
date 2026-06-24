import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  KnowledgeBaseItem,
  KnowledgeBaseItemDocument,
} from '../../schemas/knowledge-base-item.schema';

export interface KnowledgeBaseContextData {
  faqs: Array<{ title: string; content: string; tags?: string[] }>;
  policies: Array<{ title: string; content: string; tags?: string[] }>;
  serviceInfo: Array<{ title: string; content: string; tags?: string[] }>;
  custom: Array<{ title: string; content: string; tags?: string[] }>;
}

const DEFAULT_ALLOWED_ENV_MARKERS = ['staging', 'stg', 'lucien_stg'];

@Injectable()
export class KnowledgeBaseBuilder {
  constructor(
    @InjectModel(KnowledgeBaseItem.name)
    private knowledgeBaseModel: Model<KnowledgeBaseItemDocument>,
    private readonly configService: ConfigService,
  ) {}

  async build(businessId: Types.ObjectId): Promise<KnowledgeBaseContextData> {
    if (this.isVectorRuntimeEnabledForThisEnvironment()) {
      return this.emptyKnowledgeBase();
    }

    const items = await this.knowledgeBaseModel
      .find({ business: businessId, isActive: true })
      .select('type title content tags')
      .lean()
      .exec();

    return {
      faqs: items
        .filter((item) => item.type === 'faq')
        .map((item) => ({
          title: item.title,
          content: item.content,
          tags: item.tags,
        })),
      policies: items
        .filter((item) => item.type === 'policy')
        .map((item) => ({
          title: item.title,
          content: item.content,
          tags: item.tags,
        })),
      serviceInfo: items
        .filter((item) => item.type === 'service_info')
        .map((item) => ({
          title: item.title,
          content: item.content,
          tags: item.tags,
        })),
      custom: items
        .filter((item) => item.type === 'custom')
        .map((item) => ({
          title: item.title,
          content: item.content,
          tags: item.tags,
        })),
    };
  }

  private emptyKnowledgeBase(): KnowledgeBaseContextData {
    return {
      faqs: [],
      policies: [],
      serviceInfo: [],
      custom: [],
    };
  }

  private isVectorRuntimeEnabledForThisEnvironment(): boolean {
    if (!this.getBooleanConfig('KNOWLEDGE_VECTOR_ENABLED', true)) {
      return false;
    }
    const allowed = this.getAllowedEnvironmentMarkers();
    const current =
      this.configService.get<string>('APP_ENV')?.trim().toLowerCase() ||
      this.configService.get<string>('NODE_ENV')?.trim().toLowerCase() ||
      '';
    if (allowed.includes(current)) {
      return true;
    }

    return [
      this.configService.get<string>('DATABASE_URL'),
      this.configService.get<string>('integrations.qdrant.collectionName'),
      this.configService.get<string>('QDRANT_COLLECTION_NAME'),
    ].some((value) => this.containsAllowedMarker(value, allowed));
  }

  private getAllowedEnvironmentMarkers(): string[] {
    return (
      this.configService
        .get<string>('KNOWLEDGE_VECTOR_ALLOWED_ENVS')
        ?.split(',')
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean) ?? DEFAULT_ALLOWED_ENV_MARKERS
    );
  }

  private containsAllowedMarker(
    value: string | undefined,
    allowed: string[],
  ): boolean {
    const normalized = value?.trim().toLowerCase();
    if (!normalized) return false;
    return allowed.some((marker) => normalized.includes(marker));
  }

  private getBooleanConfig(key: string, fallback: boolean): boolean {
    const raw = this.configService.get<string | boolean>(key);
    if (typeof raw === 'boolean') return raw;
    if (typeof raw !== 'string') return fallback;
    const normalized = raw.trim().toLowerCase();
    if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
    if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
    return fallback;
  }
}
