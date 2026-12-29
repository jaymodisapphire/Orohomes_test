import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { createDbClient } from './client.ts';

async function main() {
  // Neon best practice: use the direct (non-pooled) connection for schema migrations.
  const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL_UNPOOLED or DATABASE_URL is required to run migrations');
  }
  const useSsl =
    process.env.DB_SSL === 'true' ||
    connectionString.includes('sslmode=require') ||
    connectionString.includes('neon.tech');

  const { db, client } = createDbClient({
    connectionString,
    max: 1,
    ssl: useSsl,
  });
  try {
    await migrate(db, { migrationsFolder: './migrations' });
    console.log('✅ Migrations applied successfully');
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
