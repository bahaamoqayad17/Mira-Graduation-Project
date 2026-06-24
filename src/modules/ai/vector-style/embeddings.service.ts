import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OpenRouter as OpenRouterClient } from '@openrouter/sdk';

const OPENROUTER_EMBEDDING_MODEL = 'openai/text-embedding-3-small';

@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);
  private readonly openrouterClient: Promise<OpenRouterClient>;

  constructor(private configService: ConfigService) {
    this.openrouterClient = this.createOpenRouterClient(
      this.getRequiredConfig('OPENROUTER_API_KEY'),
    );
  }

  /**
   * Embed a single text. Returns null if the input is empty or the provider fails.
   */
  async embed(text: string): Promise<number[] | null> {
    const t = (text ?? '').trim();
    if (!t) return null;

    try {
      const client = await this.openrouterClient;
      const res = await client.embeddings.generate({
        requestBody: {
          model: OPENROUTER_EMBEDDING_MODEL,
          input: t,
        },
      });

      if (typeof res === 'string') return null;
      const vec = res.data?.[0]?.embedding;
      return Array.isArray(vec) ? vec : null;
    } catch (err) {
      this.logger.warn('Embedding failed', err);
      return null;
    }
  }

  /**
   * Embed multiple texts in one request. Returns array of vectors (null for failed items).
   */
  async embedMany(texts: string[]): Promise<(number[] | null)[]> {
    if (!texts.length) return [];

    const indexed = texts
      .map((text, originalIndex) => ({
        originalIndex,
        text: (text ?? '').trim(),
      }))
      .filter((item) => item.text);
    const results = texts.map(() => null as number[] | null);

    if (!indexed.length) return results;

    try {
      const client = await this.openrouterClient;
      const res = await client.embeddings.generate({
        requestBody: {
          model: OPENROUTER_EMBEDDING_MODEL,
          input: indexed.map((item) => item.text),
        },
      });

      if (typeof res === 'string') return results;

      for (const item of res.data ?? []) {
        const responseIndex = item.index;
        if (
          typeof responseIndex === 'number' &&
          indexed[responseIndex] &&
          Array.isArray(item.embedding)
        ) {
          results[indexed[responseIndex].originalIndex] = item.embedding;
        }
      }

      return results;
    } catch (err) {
      this.logger.warn('Embedding batch failed', err);
      return results;
    }
  }

  isAvailable(): boolean {
    return true;
  }

  private createOpenRouterClient(apiKey: string): Promise<OpenRouterClient> {
    const httpReferer = this.configService.get<string>(
      'OPENROUTER_HTTP_REFERER',
    );
    const appTitle = this.configService.get<string>('OPENROUTER_APP_TITLE');

    return this.importOpenRouterSdk().then(
      ({ OpenRouter }) =>
        new OpenRouter({
          apiKey,
          httpReferer,
          appTitle,
          timeoutMs: this.getNumericConfig('OPENROUTER_TIMEOUT', 30000),
        }),
    );
  }

  private async importOpenRouterSdk(): Promise<
    typeof import('@openrouter/sdk')
  > {
    const importer = new Function('specifier', 'return import(specifier)') as (
      specifier: string,
    ) => Promise<typeof import('@openrouter/sdk')>;

    return importer('@openrouter/sdk');
  }

  private getRequiredConfig(key: string): string {
    const value = this.configService.get<string>(key)?.trim();
    if (!value) {
      throw new Error(`${key} is required for OpenRouter embeddings service`);
    }
    return value;
  }

  private getNumericConfig(key: string, fallback: number): number {
    const raw = this.configService.get<string | number>(key);
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      return raw;
    }

    if (typeof raw === 'string' && raw.trim()) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }

    return fallback;
  }
}
