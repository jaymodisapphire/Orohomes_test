import { createDbClient } from '../client.ts';
import { seedDatabase } from './runner.ts';

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PROD_SEED !== 'true') {
    throw new Error('Refusing to run dev seed in production without ALLOW_PROD_SEED=true');
  }
  const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL_UNPOOLED or DATABASE_URL is required to run seed');
  }
  const useSsl =
    process.env.DB_SSL === 'true' ||
    connectionString.includes('sslmode=require') ||
    connectionString.includes('neon.tech');

  const { db, client } = createDbClient({
    connectionString,
    ssl: useSsl,
  });
  try {
    const summary = await seedDatabase(db);
    console.log('✅ ORO HOME Ahmedabad seed complete:', summary);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
