import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

export type BackgroundJobPriority = 1 | 2 | 3;
type QueueLaneName = 'default' | 'smsReply';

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
  enqueuedAt: number;
};

type QueueLaneState = {
  name: QueueLaneName;
  queue: BackgroundJob[];
  processing: number;
  concurrency: number;
  wakeupTimer?: NodeJS.Timeout;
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
const DEFAULT_LANE_CONCURRENCY = 1;
const SMS_REPLY_LANE_CONCURRENCY = 2;

@Injectable()
export class AIBackgroundQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(AIBackgroundQueueService.name);
  private readonly dedupe = new Map<string, number>();
  private readonly lanes: Record<QueueLaneName, QueueLaneState> = {
    default: {
      name: 'default',
      queue: [],
      processing: 0,
      concurrency: DEFAULT_LANE_CONCURRENCY,
    },
    smsReply: {
      name: 'smsReply',
      queue: [],
      processing: 0,
      concurrency: SMS_REPLY_LANE_CONCURRENCY,
    },
  };

  onModuleDestroy(): void {
    for (const lane of Object.values(this.lanes)) {
      if (lane.wakeupTimer) clearTimeout(lane.wakeupTimer);
      lane.wakeupTimer = undefined;
    }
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

    const lane = this.resolveLane(label);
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
      enqueuedAt: now,
    };

    lane.queue.push(job);
    this.logger.log(
      `[Timing] BGQueue enqueue ${job.label}: lane=${lane.name}, q=${lane.queue.length}, priority=${job.priority}, delayMs=${Math.max(0, opts?.delayMs ?? 0)}`,
    );
    this.sortQueue(lane.queue);
    this.maybeStartLane(lane.name);
  }

  private normalizePriority(priority?: number): BackgroundJobPriority {
    if (priority === 1 || priority === 2 || priority === 3) return priority;
    return 2;
  }

  private resolveLane(label: string): QueueLaneState {
    if (label.startsWith('sms.reply.')) {
      return this.lanes.smsReply;
    }
    return this.lanes.default;
  }

  private maybeStartLane(laneName: QueueLaneName): void {
    const lane = this.lanes[laneName];
    if (!lane.queue.length) return;

    const now = Date.now();
    this.cleanupDedupe(now);
    this.sortQueue(lane.queue);
    const next = lane.queue[0];
    if (!next) return;

    if (next.nextRunAt > now) {
      this.scheduleLaneWakeup(lane, next.nextRunAt - now);
      return;
    }

    while (lane.processing < lane.concurrency && this.hasReadyJob(lane)) {
      lane.processing += 1;
      void this.drainLaneWorker(laneName);
    }
  }

  private hasReadyJob(lane: QueueLaneState): boolean {
    const next = lane.queue[0];
    return !!next && next.nextRunAt <= Date.now();
  }

  private scheduleLaneWakeup(lane: QueueLaneState, delayMs: number): void {
    if (lane.processing >= lane.concurrency) return;
    if (lane.wakeupTimer) clearTimeout(lane.wakeupTimer);
    lane.wakeupTimer = setTimeout(
      () => {
        lane.wakeupTimer = undefined;
        this.maybeStartLane(lane.name);
      },
      Math.max(0, delayMs),
    );
  }

  private async drainLaneWorker(laneName: QueueLaneName): Promise<void> {
    const lane = this.lanes[laneName];
    try {
      while (lane.queue.length > 0) {
        const now = Date.now();
        this.cleanupDedupe(now);
        this.sortQueue(lane.queue);

        const next = lane.queue[0];
        if (!next) return;
        if (next.nextRunAt > now) {
          this.scheduleLaneWakeup(lane, next.nextRunAt - now);
          return;
        }

        lane.queue.shift();
        const startedAt = process.hrtime.bigint();
        const waitMs = now - next.enqueuedAt;
        try {
          await next.handler();
          const elapsedMs =
            Number(process.hrtime.bigint() - startedAt) / 1_000_000;
          this.logger.log(
            `[Timing] BGQueue ${next.label}#${next.attempts + 1}: lane=${lane.name}, wait=${waitMs}ms, run=${elapsedMs.toFixed(2)}ms (ok)`,
          );
        } catch (err) {
          const elapsedMs =
            Number(process.hrtime.bigint() - startedAt) / 1_000_000;
          next.attempts += 1;
          if (next.attempts < next.maxAttempts) {
            const backoffMs = BASE_RETRY_DELAY_MS * 2 ** (next.attempts - 1);
            next.nextRunAt = Date.now() + backoffMs;
            lane.queue.push(next);
            this.sortQueue(lane.queue);
            this.logger.warn(
              `[Timing] BGQueue ${next.label}#${next.attempts}: lane=${lane.name}, wait=${waitMs}ms, run=${elapsedMs.toFixed(2)}ms (retry in ${backoffMs}ms)`,
            );
          } else {
            this.logger.warn(
              `[Timing] BGQueue ${next.label}#${next.attempts}: lane=${lane.name}, wait=${waitMs}ms, run=${elapsedMs.toFixed(2)}ms (dropped)`,
            );
            this.logger.log(`Background job failed: ${next.label}`, err);
          }
        }
      }
    } finally {
      lane.processing = Math.max(0, lane.processing - 1);
      this.maybeStartLane(lane.name);
    }
  }

  private sortQueue(queue: BackgroundJob[]): void {
    queue.sort((a, b) => {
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
