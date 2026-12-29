import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { createDbClient } from './client.ts';

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required to run migrations');
  }
  const { db, client } = createDbClient({
    connectionString,
    max: 1,
    ssl: process.env.DB_SSL === 'true',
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
