import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

type QueueJob = {
  id: string;
  createdAt: number;
  attempts: number;
  maxAttempts: number;
  nextRunAt: number;
  handler: () => Promise<void>;
};

type EnqueueOptions = {
  maxAttempts?: number;
  delayMs?: number;
};

const DEFAULT_MAX_ATTEMPTS = 3;
const BASE_RETRY_DELAY_MS = 200;
const MAX_QUEUE_SIZE = 5000;

@Injectable()
export class AuditBackgroundQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(AuditBackgroundQueueService.name);
  private readonly queue: QueueJob[] = [];
  private processing = false;
  private wakeupTimer?: NodeJS.Timeout;

  enqueue(handler: () => Promise<void>, opts?: EnqueueOptions): void {
    const now = Date.now();
    const job: QueueJob = {
      id: `audit-${now}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: now,
      attempts: 0,
      maxAttempts: Math.max(1, opts?.maxAttempts ?? DEFAULT_MAX_ATTEMPTS),
      nextRunAt: now + Math.max(0, opts?.delayMs ?? 0),
      handler,
    };

    if (this.queue.length >= MAX_QUEUE_SIZE) {
      this.queue.shift();
      this.logger.warn(
        `Audit queue overflowed ${MAX_QUEUE_SIZE} items; dropped oldest job`,
      );
    }

    this.queue.push(job);
    this.sortQueue();
    this.scheduleDrain(0);
  }

  onModuleDestroy(): void {
    if (this.wakeupTimer) {
      clearTimeout(this.wakeupTimer);
      this.wakeupTimer = undefined;
    }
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
        this.sortQueue();
        const now = Date.now();
        const next = this.queue[0];
        if (!next) return;

        if (next.nextRunAt > now) {
          this.scheduleDrain(next.nextRunAt - now);
          return;
        }

        this.queue.shift();
        try {
          await next.handler();
        } catch (error) {
          next.attempts += 1;
          if (next.attempts < next.maxAttempts) {
            const backoffMs =
              BASE_RETRY_DELAY_MS * Math.pow(2, next.attempts - 1);
            next.nextRunAt = Date.now() + backoffMs;
            this.queue.push(next);
            this.sortQueue();
          } else {
            this.logger.warn(
              `Dropped audit job ${next.id} after ${next.attempts} attempts`,
            );
            this.logger.log(error as never);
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
      return a.createdAt - b.createdAt;
    });
  }
}
