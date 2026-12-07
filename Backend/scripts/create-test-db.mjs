import 'dotenv/config';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';

const directUrl = process.env.DATABASE_URL;
if (!directUrl) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}

const url = new URL(directUrl);
const originalDatabase = url.pathname.replace(/^\//, '') || 'postgres';
const testDatabase = 'powerplant360_test';

url.pathname = `/${testDatabase}`;
const testUrl = url.toString();

const admin = new pg.Client({ connectionString: directUrl });
await admin.connect();

const existing = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [testDatabase]);

if (existing.rowCount === 0) {
  await admin.query(`CREATE DATABASE "${testDatabase}"`);
  console.log(`Created database ${testDatabase} (from ${originalDatabase}).`);
} else {
  console.log(`Database ${testDatabase} already exists.`);
}

await admin.end();

const envPath = path.resolve('.env');
let envContents = await readFile(envPath, 'utf8');
const line = `TEST_DATABASE_URL=${testUrl}`;

if (/^TEST_DATABASE_URL=.*$/m.test(envContents)) {
  envContents = envContents.replace(/^TEST_DATABASE_URL=.*$/m, line);
} else {
  envContents += `\n${line}\n`;
}

await writeFile(envPath, envContents, 'utf8');
console.log('TEST_DATABASE_URL updated in .env.');
