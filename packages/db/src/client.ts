import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema/index.ts';

export type OroDatabase = PostgresJsDatabase<typeof schema>;

export interface DbClientOptions {
  connectionString: string;
  max?: number;
  ssl?: boolean;
}

export function createDbClient(options: DbClientOptions) {
  const client = postgres(options.connectionString, {
    max: options.max ?? 10,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false, // Required for PgBouncer / Supabase transaction pooling
    ssl: options.ssl ? 'require' : undefined,
  });

  const db = drizzle(client, { schema });
  return { db, client };
}
