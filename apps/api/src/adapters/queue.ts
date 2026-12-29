/**
 * QueueAdapter interface for async background workflows:
 * - Visit confirmation SMS/email
 * - Payment receipt PDF generation
 * - Payout settlement reconciliation
 * - Expired booking hold cleanup
 *
 * v1 uses non-blocking in-process dispatch. Swap to Upstash QStash / BullMQ via env config.
 */
export interface QueueJob<TPayload = unknown> {
  topic: string;
  payload: TPayload;
  idempotencyKey?: string;
  delaySeconds?: number;
}

export interface QueueAdapter {
  enqueue<TPayload>(job: QueueJob<TPayload>): Promise<{ jobId: string; driver: string }>;
}

export class InProcessQueueAdapter implements QueueAdapter {
  private readonly handlers = new Map<string, (payload: unknown) => Promise<void>>();
  private counter = 0;

  register<TPayload>(topic: string, handler: (payload: TPayload) => Promise<void>) {
    this.handlers.set(topic, handler as (payload: unknown) => Promise<void>);
  }

  async enqueue<TPayload>(job: QueueJob<TPayload>) {
    const jobId = `job_${++this.counter}_${Date.now()}`;
    const handler = this.handlers.get(job.topic);
    if (handler) {
      queueMicrotask(() => {
        void handler(job.payload).catch(() => {
          // Logged at handler boundary in production
        });
      });
    }
    return { jobId, driver: 'in_process' };
  }
}
