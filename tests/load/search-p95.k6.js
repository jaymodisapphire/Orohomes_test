import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

/**
 * k6 Load & Cache-Hit Sanity Test for ORO HOME /api/v1/pgs (Ahmedabad search).
 * Run: k6 run -e API_BASE_URL=http://localhost:4000/api/v1 tests/load/search-p95.k6.js
 */
const cacheHitRate = new Rate('oro_search_cache_hit_rate');
const searchLatency = new Trend('oro_search_duration_ms', true);

export const options = {
  stages: [
    { duration: '15s', target: 15 },
    { duration: '30s', target: 40 },
    { duration: '15s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<400'],
    oro_search_duration_ms: ['p(95)<250'],
    oro_search_cache_hit_rate: ['rate>0.7'],
  },
};

const API_BASE = __ENV.API_BASE_URL || 'http://localhost:4000/api/v1';
const LOCALITIES = ['navrangpura', 'vastrapur', 'satellite', 'gota', 'thaltej', 'prahlad-nagar'];

export default function () {
  const locality = LOCALITIES[Math.floor(Math.random() * LOCALITIES.length)];
  const res = http.get(`${API_BASE}/pgs?locality=${locality}&limit=12`, {
    headers: { Accept: 'application/json' },
  });

  const ok = check(res, {
    'status is 200': (r) => r.status === 200,
    'ok envelope true': (r) => r.json('ok') === true,
    'correlation header present': (r) => Boolean(r.headers['X-Correlation-Id']),
  });

  if (ok) {
    searchLatency.add(res.timings.duration);
    cacheHitRate.add(res.headers['X-Cache'] === 'HIT');
  }

  sleep(0.2);
}
