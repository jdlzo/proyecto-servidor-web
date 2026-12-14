import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Client } = pg;
const __dirname = dirname(fileURLToPath(import.meta.url));

const config = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
};

const sql = await readFile(resolve(__dirname, '..', 'database', 'init.sql'), 'utf8');

const attempts = 30;
for (let i = 1; i <= attempts; i++) {
  const client = new Client(config);
  try {
    await client.connect();
    await client.query(sql);
    await client.end();
    console.log('init.sql aplicado correctamente');
    process.exit(0);
  } catch (err) {
    await client.end().catch(() => {});
    console.error(`Intento ${i}/${attempts} falló: ${err.message}`);
    if (i === attempts) process.exit(1);
    await new Promise((r) => setTimeout(r, 2000));
  }
}