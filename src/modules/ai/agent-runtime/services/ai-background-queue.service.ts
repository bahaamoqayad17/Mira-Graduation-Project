import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

export type BackgroundJobPriority = 1 | 2 | 3;

type BackgroundJob = {
  id: string;
  label: string;
  priority: BackgroundJobPriority;
  attempts: number;
  maxAttempts: number;
  nextRunAt: number;
  dedupeKey?: string;
  handler: () => Promise<void>;
  createdAt: number;
};

type EnqueueOptions = {
  priority?: BackgroundJobPriority;
  maxAttempts?: number;
  delayMs?: number;
  dedupeKey?: string;
};

const DEFAULT_MAX_ATTEMPTS = 3;
const DEDUPE_TTL_MS = 60_000;
const BASE_RETRY_DELAY_MS = 250;

@Injectable()
export class AIBackgroundQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(AIBackgroundQueueService.name);
  private readonly queue: BackgroundJob[] = [];
  private readonly dedupe = new Map<string, number>();
  private processing = false;
  private wakeupTimer?: NodeJS.Timeout;

  onModuleDestroy(): void {
    if (this.wakeupTimer) clearTimeout(this.wakeupTimer);
    this.wakeupTimer = undefined;
  }

  enqueue(
    label: string,
    handler: () => Promise<void>,
    opts?: EnqueueOptions,
  ): void {
    const now = Date.now();
    this.cleanupDedupe(now);

    const dedupeKey = opts?.dedupeKey?.trim();
    if (dedupeKey && this.dedupe.has(dedupeKey)) {
      this.logger.log(`Skipped duplicate background job: ${label}`);
      return;
    }
    if (dedupeKey) {
      this.dedupe.set(dedupeKey, now + DEDUPE_TTL_MS);
    }

    const job: BackgroundJob = {
      id: `${label}-${now}-${Math.random().toString(36).slice(2, 8)}`,
      label,
      priority: this.normalizePriority(opts?.priority),
      attempts: 0,
      maxAttempts: Math.max(1, opts?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS),
      nextRunAt: now + Math.max(0, opts?.delayMs ?? 0),
      dedupeKey,
      handler,
      createdAt: now,
    };

    this.queue.push(job);
    this.sortQueue();
    this.scheduleDrain(0);
  }

  private normalizePriority(priority?: number): BackgroundJobPriority {
    if (priority === 1 || priority === 2 || priority === 3) return priority;
    return 2;
  }

  private scheduleDrain(delayMs: number): void {
    if (this.processing) return;
    if (this.wakeupTimer) clearTimeout(this.wakeupTimer);
    this.wakeupTimer = setTimeout(
      () => {
        this.wakeupTimer = undefined;
        void this.drain();
      },
      Math.max(0, delayMs),
    );
  }

  private async drain(): Promise<void> {
    if (this.processing) return;
    this.processing = true;
    try {
      while (this.queue.length > 0) {
        const now = Date.now();
        this.cleanupDedupe(now);
        this.sortQueue();

        const next = this.queue[0];
        if (!next) return;
        if (next.nextRunAt > now) {
          this.scheduleDrain(next.nextRunAt - now);
          return;
        }

        this.queue.shift();
        const startedAt = process.hrtime.bigint();
        try {
          await next.handler();
          const elapsedMs =
            Number(process.hrtime.bigint() - startedAt) / 1_000_000;
          this.logger.log(
            `[Timing] BGQueue ${next.label}#${next.attempts + 1}: ${elapsedMs.toFixed(2)}ms (ok)`,
          );
        } catch (err) {
          const elapsedMs =
            Number(process.hrtime.bigint() - startedAt) / 1_000_000;
          next.attempts += 1;
          if (next.attempts < next.maxAttempts) {
            const backoffMs = BASE_RETRY_DELAY_MS * 2 ** (next.attempts - 1);
            next.nextRunAt = Date.now() + backoffMs;
            this.queue.push(next);
            this.sortQueue();
            this.logger.warn(
              `[Timing] BGQueue ${next.label}#${next.attempts}: ${elapsedMs.toFixed(2)}ms (retry in ${backoffMs}ms)`,
            );
          } else {
            this.logger.warn(
              `[Timing] BGQueue ${next.label}#${next.attempts}: ${elapsedMs.toFixed(2)}ms (dropped)`,
            );
            this.logger.log(`Background job failed: ${next.label}`, err);
          }
        }
      }
    } finally {
      this.processing = false;
    }
  }

  private sortQueue(): void {
    this.queue.sort((a, b) => {
      if (a.nextRunAt !== b.nextRunAt) return a.nextRunAt - b.nextRunAt;
      if (a.priority !== b.priority) return a.priority - b.priority;
      return a.createdAt - b.createdAt;
    });
  }

  private cleanupDedupe(now: number): void {
    for (const [key, expiry] of this.dedupe.entries()) {
      if (expiry > now) continue;
      this.dedupe.delete(key);
    }
  }
}
