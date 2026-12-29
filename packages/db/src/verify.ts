import postgres from 'postgres';

async function main() {
  const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL_UNPOOLED or DATABASE_URL is required');
  }
  const useSsl =
    process.env.DB_SSL === 'true' ||
    connectionString.includes('sslmode=require') ||
    connectionString.includes('neon.tech');

  const sql = postgres(connectionString, {
    ssl: useSsl ? 'require' : undefined,
    max: 1,
    prepare: false,
  });

  try {
    const tables = await sql<{ table_name: string }[]>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `;

    const summary: { table: string; rows: number }[] = [];
    for (const { table_name } of tables) {
      const rows = await sql.unsafe<{ cnt: number }[]>(
        `SELECT count(*)::int AS cnt FROM public."${table_name}"`,
      );
      summary.push({ table: table_name, rows: rows[0]?.cnt ?? 0 });
    }

    const nonAmd = await sql<{ cnt: number }[]>`
      SELECT count(*)::int AS cnt FROM public.pg_properties WHERE city <> 'Ahmedabad'
    `;

    console.table(summary);
    console.log(`Total public tables: ${summary.length}`);
    console.log(`Non-Ahmedabad PGs: ${nonAmd[0]?.cnt ?? 0}`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
