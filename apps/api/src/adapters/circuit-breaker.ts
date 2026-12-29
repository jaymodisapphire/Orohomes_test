/**
 * Lightweight timeout + circuit-breaker wrapper for external I/O
 * (payment gateways, SMS/OTP providers, object storage presigning, webhooks).
 */
export type CircuitState = 'closed' | 'open' | 'half_open';

export interface CircuitBreakerOptions {
  name: string;
  failureThreshold?: number;
  resetTimeoutMs?: number;
  callTimeoutMs?: number;
}

export class CircuitOpenError extends Error {
  constructor(name: string) {
    super(`Circuit breaker "${name}" is OPEN — failing fast to protect downstream service`);
    this.name = 'CircuitOpenError';
  }
}

export class CircuitBreaker {
  readonly name: string;
  private readonly failureThreshold: number;
  private readonly resetTimeoutMs: number;
  private readonly callTimeoutMs: number;
  private state: CircuitState = 'closed';
  private failureCount = 0;
  private openedAt = 0;

  constructor(options: CircuitBreakerOptions) {
    this.name = options.name;
    this.failureThreshold = options.failureThreshold ?? 5;
    this.resetTimeoutMs = options.resetTimeoutMs ?? 30_000;
    this.callTimeoutMs = options.callTimeoutMs ?? 5_000;
  }

  getState(): CircuitState {
    if (this.state === 'open' && Date.now() - this.openedAt >= this.resetTimeoutMs) {
      this.state = 'half_open';
    }
    return this.state;
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    const current = this.getState();
    if (current === 'open') {
      throw new CircuitOpenError(this.name);
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await Promise.race([
        fn(),
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(
            () => reject(new Error(`Circuit "${this.name}" call timed out after ${this.callTimeoutMs}ms`)),
            this.callTimeoutMs,
          );
        }),
      ]);
      this.failureCount = 0;
      this.state = 'closed';
      return result;
    } catch (err) {
      this.failureCount += 1;
      if (this.failureCount >= this.failureThreshold || current === 'half_open') {
        this.state = 'open';
        this.openedAt = Date.now();
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
