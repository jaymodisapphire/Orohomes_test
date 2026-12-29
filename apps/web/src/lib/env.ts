import { z } from 'zod';
import { LOCKED_CITY } from '@oro/shared';

// Strictly PUBLIC env vars only — never put server secrets in VITE_* variables!
const publicEnvSchema = z.object({
  VITE_API_BASE_URL: z.string().default('/api/v1'),
  VITE_APP_NAME: z.string().default('ORO HOME'),
  VITE_LOCKED_CITY: z.literal(LOCKED_CITY).default(LOCKED_CITY),
});

export const publicEnv = publicEnvSchema.parse({
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
  VITE_APP_NAME: import.meta.env.VITE_APP_NAME,
  VITE_LOCKED_CITY: import.meta.env.VITE_LOCKED_CITY ?? LOCKED_CITY,
});
