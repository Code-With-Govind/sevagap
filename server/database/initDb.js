// SevaGap Non-Destructive Database Schema & Full 10-Table Migration Runner
// 1. Creates sevagap_db and missing tables using CREATE TABLE IF NOT EXISTS.
// 2. Checks table/column existence and applies additive column migrations across ALL 10 tables
//    with strictly neutral defaults (legacy records are never populated with Nandurbar values).
// 3. Upgrades any legacy ON DELETE CASCADE foreign keys to ON DELETE RESTRICT.
// 4. Never runs seeding automatically; run `npm run db:seed -- --confirm-replace-dataset`.
import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { runSafeMigrations } from './migrations.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const {
  DB_HOST = 'localhost',
  DB_PORT = 3306,
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'sevagap_db',
} = process.env;

export async function initializeDatabase() {
  console.log(`[SevaGap DB] Connecting to MySQL at ${DB_HOST}:${DB_PORT} for '${DB_NAME}' (non-destructive mode)...`);

  let connection;
  try {
    connection = await mysql.createConnection({
      host: DB_HOST,
      port: Number(DB_PORT),
      user: DB_USER,
      password: DB_PASSWORD,
      multipleStatements: true,
    });

    console.log('[SevaGap DB] Connected to MySQL Server.');

    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
    console.log('[SevaGap DB] Applying non-destructive schema definitions (CREATE TABLE IF NOT EXISTS)...');
    await connection.query(schemaSql);
    await connection.changeUser({ database: DB_NAME });

    const migrationResult = await runSafeMigrations(connection, DB_NAME);
    console.log(
      `[SevaGap DB] Verified ${migrationResult.verifiedTables} project tables (${migrationResult.addedColumns.length} column(s) added, ${migrationResult.enforcedColumns.length} enforced NOT NULL, ${migrationResult.upgradedForeignKeys.length} FK(s) upgraded to ON DELETE RESTRICT, ${migrationResult.addedConstraints.length} constraint(s)/index(es) added).`
    );
    if (migrationResult.addedColumns.length > 0) {
      console.log(`  Added columns:     ${migrationResult.addedColumns.join(', ')}`);
    }
    if (migrationResult.upgradedForeignKeys.length > 0) {
      const fkLabels = migrationResult.upgradedForeignKeys.map(
        (fk) => `${fk.table}.${fk.constraint} (${fk.columns.join(',')} -> ${fk.refTable} ON UPDATE ${fk.onUpdate})`
      );
      console.log(`  Upgraded FKs:      ${fkLabels.join('; ')}`);
    }
    if (migrationResult.addedConstraints.length > 0) {
      console.log(`  Added constraints: ${migrationResult.addedConstraints.join(', ')}`);
    }

    console.log('\n[Next Step — Explicitly Controlled Dataset Seeding]');
    console.log('To import the audited Nandurbar datasets (replaces only managed Nandurbar/PLACEHOLDER');
    console.log('dataset records without deleting unrelated custom rows), run:');
    console.log('  npm run db:seed -- --confirm-replace-dataset\n');
  } catch (err) {
    console.error(`[SevaGap DB Error] Schema migration failed:`, err.message);
    console.log(`[SevaGap DB Tip] Ensure MySQL is running and DB_USER/DB_PASSWORD in server/.env are valid.`);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

const isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirectExecution) {
  initializeDatabase();
}
