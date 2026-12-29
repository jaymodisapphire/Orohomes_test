/**
 * Lightweight rolling latency & request metrics tracker with OpenTelemetry hook interface.
 * Exposes p50 / p95 / p99 latency and cache hit ratio via GET /metrics.
 */
export interface TelemetrySpan {
  name: string;
  end(attrs?: Record<string, string | number | boolean>): void;
}

export interface MetricsSnapshot {
  totalRequests: number;
  errorCount: number;
  cacheHits: number;
  cacheMisses: number;
  cacheHitRatio: number;
  latencyMs: {
    p50: number;
    p95: number;
    p99: number;
    max: number;
  };
}

export class MetricsRegistry {
  private readonly samples: number[] = [];
  private readonly maxSamples = 1000;
  private totalRequests = 0;
  private errorCount = 0;
  private cacheHits = 0;
  private cacheMisses = 0;

  recordRequest(durationMs: number, statusCode: number, cacheStatus?: string | null) {
    this.totalRequests += 1;
    if (statusCode >= 500) this.errorCount += 1;
    if (cacheStatus === 'HIT') this.cacheHits += 1;
    if (cacheStatus === 'MISS') this.cacheMisses += 1;

    if (this.samples.length >= this.maxSamples) {
      this.samples.shift();
    }
    this.samples.push(durationMs);
  }

  startSpan(name: string): TelemetrySpan {
    const startedAt = Date.now();
    return {
      name,
      end: (_attrs) => {
        // Hook point for OpenTelemetry SDK tracer.startSpan() when OTEL_EXPORTER_OTLP_ENDPOINT is configured
        void (Date.now() - startedAt);
      },
    };
  }

  snapshot(): MetricsSnapshot {
    const sorted = [...this.samples].sort((a, b) => a - b);
    const pct = (p: number) => {
      if (sorted.length === 0) return 0;
      const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
      return sorted[idx] ?? 0;
    };
    const totalCache = this.cacheHits + this.cacheMisses;

    return {
      totalRequests: this.totalRequests,
      errorCount: this.errorCount,
      cacheHits: this.cacheHits,
      cacheMisses: this.cacheMisses,
      cacheHitRatio: totalCache > 0 ? Number((this.cacheHits / totalCache).toFixed(3)) : 0,
      latencyMs: {
        p50: pct(50),
        p95: pct(95),
        p99: pct(99),
        max: sorted.at(-1) ?? 0,
      },
    };
  }
}

export const globalMetrics = new MetricsRegistry();
