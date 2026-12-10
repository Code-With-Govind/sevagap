// Realistic Populated Legacy MySQL Strict-Mode Migration Compatibility,
// Constraint Verification, Scoped Composite FK Safety, and Transaction Order Test Suite.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PROJECT_TABLES, REQUIRED_SCHEMA_SPEC, runSafeMigrations } from './database/migrations.js';
import { seedNandurbarDatabase } from './database/seedNandurbar.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Stateful Strict-Mode MySQL Schema Emulator:
 * Maintains real table schemas (columns, PKs, unique keys, indexes, single/composite FKs)
 * alongside populated row arrays, enforcing MySQL strict SQL mode and dynamic INFORMATION_SCHEMA queries.
 */
function createStrictLegacyDatabaseEngine({ tamperVillageCountOnSelect = false } = {}) {
  const schema = {
    // 10 Legacy SevaGap project tables (populated & missing columns, indexes, UQs, FKs)
    districts: {
      columns: new Map([
        ['district_id', { notNull: true, defaultVal: undefined }],
        ['district_name', { notNull: true, defaultVal: undefined }],
        ['district_code', { notNull: false, defaultVal: null }],
        ['division', { notNull: true, defaultVal: 'Unknown' }],
        ['region_type', { notNull: false, defaultVal: null }],
        ['population', { notNull: false, defaultVal: null }],
        ['created_at', { notNull: false, defaultVal: 'CURRENT_TIMESTAMP' }],
        ['updated_at', { notNull: false, defaultVal: 'CURRENT_TIMESTAMP' }],
      ]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['district_id'] }]]), // Missing uq_district_code & idx_division
      foreignKeys: [],
      rows: [
        { district_id: 'custom-dist', district_name: 'Custom User District', district_code: 'USR-1', division: 'Pune', region_type: 'Custom', population: '1.0M' },
        { district_id: 'pune', district_name: 'Pune', district_code: 'MH-PU', division: 'Pune', region_type: 'Urban', population: '9.4M' },
        { district_id: 'solapur', district_name: 'Solapur', district_code: 'MH-SO', division: 'Pune', region_type: 'Agrarian', population: '4.3M' },
        { district_id: 'nandurbar', district_name: 'Nandurbar', district_code: 'MH-ND', division: 'Nashik', region_type: 'Tribal', population: '1.6M' },
      ],
    },
    talukas: {
      columns: new Map([
        ['taluka_id', { notNull: true, defaultVal: undefined }],
        ['district_id', { notNull: true, defaultVal: undefined }],
        ['taluka_name', { notNull: true, defaultVal: undefined }],
        ['total_villages', { notNull: true, defaultVal: 0 }],
        ['total_schools', { notNull: true, defaultVal: 0 }],
      ]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['taluka_id'] }]]), // Missing uq_taluka_name & idx_taluka_rank
      foreignKeys: [
        { constraintName: 'fk_taluka_district', columns: ['district_id'], refTable: 'districts', refColumns: ['district_id'], deleteRule: 'CASCADE', updateRule: 'NO ACTION' },
      ],
      rows: [
        { taluka_id: 'legacy-taluka', district_id: 'custom-dist', taluka_name: 'Legacy Taluka', total_villages: 12, total_schools: 8 },
      ],
    },
    villages: {
      columns: new Map([
        ['village_code', { notNull: true, defaultVal: undefined }],
        ['district_id', { notNull: true, defaultVal: undefined }],
        ['taluka_id', { notNull: true, defaultVal: undefined }],
        ['taluka_name', { notNull: true, defaultVal: '' }],
        ['village_name_english', { notNull: true, defaultVal: '' }],
        ['matched_school_count', { notNull: true, defaultVal: 0 }],
      ]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['village_code'] }]]), // Missing indexes
      foreignKeys: [
        { constraintName: 'fk_village_taluka', columns: ['taluka_id'], refTable: 'talukas', refColumns: ['taluka_id'], deleteRule: 'CASCADE', updateRule: 'CASCADE' },
        // Missing fk_village_district (to test safe FK addition after orphan check)
      ],
      rows: [
        { village_code: 999001, district_id: 'custom-dist', taluka_id: 'legacy-taluka', taluka_name: 'Legacy Taluka', village_name_english: 'Custom Village', matched_school_count: 1 },
      ],
    },
    education_data: {
      columns: new Map([
        ['education_id', { notNull: true, defaultVal: undefined, autoIncrement: true }],
        ['district_id', { notNull: true, defaultVal: undefined }],
        ['academic_year', { notNull: false, defaultVal: null }],
        ['school_electrification_rate', { notNull: true, defaultVal: 0 }],
        ['data_source', { notNull: false, defaultVal: null }],
        ['data_status', { notNull: true, defaultVal: 'UNKNOWN' }],
      ]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['education_id'] }]]),
      foreignKeys: [
        { constraintName: 'fk_edu_district', columns: ['district_id'], refTable: 'districts', refColumns: ['district_id'], deleteRule: 'CASCADE', updateRule: 'SET NULL' },
      ],
      rows: [
        { education_id: 1, district_id: 'pune', academic_year: '2023-24', school_electrification_rate: 95, data_source: 'Custom', data_status: 'USER_CUSTOM' },
        { education_id: 2, district_id: 'solapur', academic_year: '2023-24', school_electrification_rate: 90, data_source: 'Demo', data_status: 'PLACEHOLDER' },
      ],
    },
    healthcare_data: {
      columns: new Map([
        ['healthcare_id', { notNull: true, defaultVal: undefined, autoIncrement: true }],
        ['district_id', { notNull: true, defaultVal: undefined }],
        ['reporting_year', { notNull: false, defaultVal: null }],
        ['data_source', { notNull: false, defaultVal: null }],
        ['data_status', { notNull: true, defaultVal: 'UNKNOWN' }],
      ]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['healthcare_id'] }]]),
      foreignKeys: [
        { constraintName: 'fk_health_district', columns: ['district_id'], refTable: 'districts', refColumns: ['district_id'], deleteRule: 'CASCADE', updateRule: 'RESTRICT' },
      ],
      rows: [],
    },
    healthcare_facilities: {
      columns: new Map([
        ['facility_id', { notNull: true, defaultVal: undefined, autoIncrement: true }],
        ['sr_no', { notNull: false, defaultVal: null }],
        ['district_id', { notNull: true, defaultVal: undefined }],
        ['hospital_name', { notNull: true, defaultVal: '' }],
        ['latitude', { notNull: false, defaultVal: null }],
        ['longitude', { notNull: false, defaultVal: null }],
        ['has_coordinates', { notNull: true, defaultVal: false }],
      ]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['facility_id'] }]]), // Missing uq_hfac_sr_no & idx_hfac_coords
      foreignKeys: [], // Missing fk_hfac_district
      rows: [
        { facility_id: 1, sr_no: 500, district_id: 'custom-dist', hospital_name: 'Legacy Custom Clinic', latitude: null, longitude: null, has_coordinates: false },
      ],
    },
    water_data: {
      columns: new Map([
        ['water_id', { notNull: true, defaultVal: undefined, autoIncrement: true }],
        ['district_id', { notNull: true, defaultVal: undefined }],
        ['reporting_year', { notNull: false, defaultVal: null }],
        ['fhtc_coverage_rate', { notNull: true, defaultVal: 0 }],
        ['data_source', { notNull: false, defaultVal: null }],
        ['data_status', { notNull: true, defaultVal: 'UNKNOWN' }],
      ]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['water_id'] }]]),
      foreignKeys: [],
      rows: [],
    },
    water_coverage_buckets: {
      columns: new Map([
        ['bucket_id', { notNull: true, defaultVal: undefined, autoIncrement: true }],
        ['district_id', { notNull: true, defaultVal: undefined }],
        ['bucket_key', { notNull: true, defaultVal: '' }],
        ['bucket_label', { notNull: true, defaultVal: '' }],
        ['habitations', { notNull: true, defaultVal: 0 }],
      ]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['bucket_id'] }]]),
      foreignKeys: [],
      rows: [],
    },
    road_network_summary: {
      columns: new Map([
        ['road_summary_id', { notNull: true, defaultVal: undefined, autoIncrement: true }],
        ['district_id', { notNull: true, defaultVal: undefined }],
        ['road_class', { notNull: true, defaultVal: '' }],
        ['road_segment_count', { notNull: true, defaultVal: 0 }],
        ['total_length_km', { notNull: true, defaultVal: 0 }],
      ]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['road_summary_id'] }]]),
      foreignKeys: [],
      rows: [],
    },
    road_surface_summary: {
      columns: new Map([
        ['surface_id', { notNull: true, defaultVal: undefined, autoIncrement: true }],
        ['district_id', { notNull: true, defaultVal: undefined }],
        ['surface_category', { notNull: true, defaultVal: '' }],
        ['road_segment_count', { notNull: true, defaultVal: 0 }],
      ]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, defaultVal: undefined, columns: ['surface_id'] }]]),
      foreignKeys: [],
      rows: [],
    },

    // Unrelated application tables in the same database (MUST remain untouched!)
    app_users: {
      columns: new Map([['user_id', { notNull: true, defaultVal: undefined }], ['email', { notNull: true, defaultVal: '' }]]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['user_id'] }]]),
      foreignKeys: [],
      rows: [{ user_id: 1, email: 'admin@example.org' }],
    },
    app_sessions: {
      columns: new Map([['session_id', { notNull: true, defaultVal: undefined }], ['user_id', { notNull: true, defaultVal: undefined }]]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['session_id'] }]]),
      foreignKeys: [
        { constraintName: 'fk_app_session_user', columns: ['user_id'], refTable: 'app_users', refColumns: ['user_id'], deleteRule: 'CASCADE', updateRule: 'CASCADE' },
      ],
      rows: [{ session_id: 's-1', user_id: 1 }],
    },
    app_org_depts: {
      columns: new Map([['org_id', { notNull: true, defaultVal: undefined }], ['dept_id', { notNull: true, defaultVal: undefined }]]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['org_id', 'dept_id'] }]]),
      foreignKeys: [],
      rows: [{ org_id: 10, dept_id: 20 }],
    },
    app_org_members: {
      columns: new Map([
        ['member_id', { notNull: true, defaultVal: undefined }],
        ['org_id', { notNull: true, defaultVal: undefined }],
        ['dept_id', { notNull: true, defaultVal: undefined }],
      ]),
      indexes: new Map([['PRIMARY', { nonUnique: 0, columns: ['member_id'] }]]),
      foreignKeys: [
        { constraintName: 'fk_app_org_dept_composite', columns: ['org_id', 'dept_id'], refTable: 'app_org_depts', refColumns: ['org_id', 'dept_id'], deleteRule: 'CASCADE', updateRule: 'RESTRICT' },
      ],
      rows: [{ member_id: 99, org_id: 10, dept_id: 20 }],
    },
  };

  function parseDef(def) {
    const isNotNull = /\bNOT\s+NULL\b/i.test(def) || /\bPRIMARY\s+KEY\b/i.test(def);
    let defaultVal;
    const defMatch = def.match(/\bDEFAULT\s+('[^']*'|NULL|CURRENT_TIMESTAMP|FALSE|TRUE|-?\d+(?:\.\d+)?)/i);
    if (defMatch) {
      const raw = defMatch[1];
      if (raw.toUpperCase() === 'NULL') defaultVal = null;
      else if (raw.toUpperCase() === 'FALSE') defaultVal = false;
      else if (raw.toUpperCase() === 'TRUE') defaultVal = true;
      else if (raw.startsWith("'")) defaultVal = raw.slice(1, -1);
      else if (!Number.isNaN(Number(raw))) defaultVal = Number(raw);
      else defaultVal = raw;
    }
    return { notNull: isNotNull, defaultVal };
  }

  function applyTableInFilter(list, tableNamesParam) {
    if (!tableNamesParam || tableNamesParam.length === 0) return list;
    const allowed = new Set(tableNamesParam);
    return list.filter((name) => allowed.has(name));
  }

  const eventLog = [];
  let inTx = false;
  let committed = false;
  let rolledBack = false;
  let snapshot = null;

  const conn = {
    get state() {
      return { schema, eventLog, inTx, committed, rolledBack };
    },
    async changeUser() {},
    async beginTransaction() {
      inTx = true;
      snapshot = {};
      for (const [t, def] of Object.entries(schema)) {
        snapshot[t] = JSON.parse(JSON.stringify(def.rows));
      }
      eventLog.push('BEGIN');
    },
    async commit() {
      eventLog.push('COMMIT');
      committed = true;
      inTx = false;
    },
    async rollback() {
      eventLog.push('ROLLBACK');
      if (snapshot) {
        for (const [t, rows] of Object.entries(snapshot)) schema[t].rows = rows;
      }
      rolledBack = true;
      inTx = false;
    },
    async query(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();
      assert.ok(!/^DROP\s+TABLE/i.test(normalized), `Forbidden DROP TABLE: ${normalized}`);
      assert.ok(!/^TRUNCATE/i.test(normalized), `Forbidden TRUNCATE: ${normalized}`);

      // INFORMATION_SCHEMA.TABLES
      if (normalized.includes('FROM INFORMATION_SCHEMA.TABLES')) {
        const [, ...tblParams] = params;
        const matched = applyTableInFilter(Object.keys(schema), tblParams);
        return [matched.map((t) => ({ TABLE_NAME: t }))];
      }

      // INFORMATION_SCHEMA.COLUMNS
      if (normalized.includes('FROM INFORMATION_SCHEMA.COLUMNS')) {
        const [, ...tblParams] = params;
        const matched = applyTableInFilter(Object.keys(schema), tblParams);
        const rows = [];
        for (const t of matched) {
          for (const [colName, meta] of schema[t].columns.entries()) {
            rows.push({
              TABLE_NAME: t,
              COLUMN_NAME: colName,
              IS_NULLABLE: meta.notNull ? 'NO' : 'YES',
              COLUMN_DEFAULT: meta.defaultVal === undefined ? null : meta.defaultVal,
            });
          }
        }
        return [rows];
      }

      // INFORMATION_SCHEMA.STATISTICS
      if (normalized.includes('FROM INFORMATION_SCHEMA.STATISTICS')) {
        const [, ...tblParams] = params;
        const matched = applyTableInFilter(Object.keys(schema), tblParams);
        const rows = [];
        for (const t of matched) {
          for (const [idxName, idx] of schema[t].indexes.entries()) {
            idx.columns.forEach((colName, i) => {
              rows.push({
                TABLE_NAME: t,
                INDEX_NAME: idxName,
                NON_UNIQUE: idx.nonUnique,
                SEQ_IN_INDEX: i + 1,
                COLUMN_NAME: colName,
              });
            });
          }
        }
        return [rows];
      }

      // INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS + KEY_COLUMN_USAGE (respects TABLE_NAME IN (...))
      if (normalized.includes('FROM INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS')) {
        const [, ...tblParams] = params;
        const matched = applyTableInFilter(Object.keys(schema), tblParams);
        const rows = [];
        for (const t of matched) {
          for (const fk of schema[t].foreignKeys) {
            const len = Math.max(fk.columns.length, fk.refColumns.length, 1);
            for (let i = 0; i < len; i++) {
              rows.push({
                CONSTRAINT_NAME: fk.constraintName,
                TABLE_NAME: t,
                REFERENCED_TABLE_NAME: fk.refTable,
                DELETE_RULE: fk.deleteRule,
                UPDATE_RULE: fk.updateRule,
                ORDINAL_POSITION: i + 1,
                COLUMN_NAME: fk.columns[i] ?? null,
                REFERENCED_COLUMN_NAME: fk.refColumns[i] ?? null,
              });
            }
          }
        }
        return [rows];
      }

      // Strict-mode ALTER TABLE ADD COLUMN
      const addColMatch = normalized.match(/^ALTER TABLE `([^`]+)` ADD COLUMN `([^`]+)` (.+)$/i);
      if (addColMatch) {
        const [, tbl, col, def] = addColMatch;
        const parsed = parseDef(def);
        if (parsed.notNull && parsed.defaultVal === undefined && schema[tbl].rows.length > 0 && !/AUTO_INCREMENT/i.test(def)) {
          throw new Error(`Strict SQL mode error: cannot ADD COLUMN '${tbl}.${col}' as NOT NULL without DEFAULT on populated table`);
        }
        schema[tbl].columns.set(col, { ...parsed, autoIncrement: /AUTO_INCREMENT/i.test(def) });
        const fillVal = parsed.defaultVal === undefined ? null : parsed.defaultVal;
        schema[tbl].rows.forEach((r, idx) => {
          r[col] = /AUTO_INCREMENT/i.test(def) ? idx + 1 : fillVal;
        });
        if (/PRIMARY\s+KEY/i.test(def)) {
          schema[tbl].indexes.set('PRIMARY', { nonUnique: 0, columns: [col] });
        }
        eventLog.push(`ADD_COL:${tbl}.${col}`);
        return [{ affectedRows: 0 }];
      }

      // Strict-mode ALTER TABLE MODIFY COLUMN
      const modColMatch = normalized.match(/^ALTER TABLE `([^`]+)` MODIFY COLUMN `([^`]+)` (.+)$/i);
      if (modColMatch) {
        const [, tbl, col, def] = modColMatch;
        const parsed = parseDef(def);
        if (parsed.notNull && schema[tbl].rows.some((r) => r[col] === null || r[col] === undefined)) {
          throw new Error(`ER_INVALID_USE_OF_NULL: cannot enforce NOT NULL on '${tbl}.${col}' with existing NULL values`);
        }
        schema[tbl].columns.set(col, parsed);
        eventLog.push(`MOD_COL:${tbl}.${col}`);
        return [{ affectedRows: 0 }];
      }

      // UPDATE neutral backfill
      const updBackfillMatch = normalized.match(/^UPDATE `([^`]+)` SET `([^`]+)` = (.+) WHERE `([^`]+)` IS NULL$/i);
      if (updBackfillMatch) {
        const [, tbl, col, expr] = updBackfillMatch;
        let val = expr;
        if (expr === 'FALSE') val = false;
        else if (expr === 'TRUE') val = true;
        else if (expr.startsWith("'")) val = expr.slice(1, -1);
        else if (!Number.isNaN(Number(expr))) val = Number(expr);
        for (const r of schema[tbl].rows) {
          if (r[col] === null || r[col] === undefined) r[col] = val;
        }
        eventLog.push(`BACKFILL:${tbl}.${col}=${expr}`);
        return [{ affectedRows: schema[tbl].rows.length }];
      }

      // ADD PRIMARY KEY / UNIQUE KEY / INDEX
      const addPkMatch = normalized.match(/^ALTER TABLE `([^`]+)` ADD PRIMARY KEY \(([^)]+)\)$/i);
      if (addPkMatch) {
        const [, tbl, colSql] = addPkMatch;
        const cols = colSql.split(',').map((s) => s.replace(/[`\s]/g, ''));
        schema[tbl].indexes.set('PRIMARY', { nonUnique: 0, columns: cols });
        eventLog.push(`ADD_PK:${tbl}`);
        return [{ affectedRows: 0 }];
      }

      const addUqMatch = normalized.match(/^ALTER TABLE `([^`]+)` ADD UNIQUE KEY `([^`]+)` \(([^)]+)\)$/i);
      if (addUqMatch) {
        const [, tbl, idxName, colSql] = addUqMatch;
        const cols = colSql.split(',').map((s) => s.replace(/[`\s]/g, ''));
        schema[tbl].indexes.set(idxName, { nonUnique: 0, columns: cols });
        eventLog.push(`ADD_UQ:${tbl}.${idxName}`);
        return [{ affectedRows: 0 }];
      }

      const addIdxMatch = normalized.match(/^ALTER TABLE `([^`]+)` ADD INDEX `([^`]+)` \(([^)]+)\)$/i);
      if (addIdxMatch) {
        const [, tbl, idxName, colSql] = addIdxMatch;
        const cols = colSql.split(',').map((s) => s.replace(/[`\s]/g, ''));
        schema[tbl].indexes.set(idxName, { nonUnique: 1, columns: cols });
        eventLog.push(`ADD_IDX:${tbl}.${idxName}`);
        return [{ affectedRows: 0 }];
      }

      // DROP / ADD FOREIGN KEY
      const dropFkMatch = normalized.match(/^ALTER TABLE `([^`]+)` DROP FOREIGN KEY `([^`]+)`$/i);
      if (dropFkMatch) {
        const [, tbl, name] = dropFkMatch;
        schema[tbl].foreignKeys = schema[tbl].foreignKeys.filter((f) => f.constraintName !== name);
        eventLog.push(`DROP_FK:${tbl}.${name}`);
        return [{ affectedRows: 0 }];
      }

      const addFkMatch = normalized.match(
        /^ALTER TABLE `([^`]+)` ADD CONSTRAINT `([^`]+)` FOREIGN KEY \(([^)]+)\) REFERENCES `([^`]+)`\(([^)]+)\) ON DELETE (RESTRICT|NO ACTION|CASCADE|SET NULL|SET DEFAULT) ON UPDATE (RESTRICT|NO ACTION|CASCADE|SET NULL|SET DEFAULT)$/i
      );
      if (addFkMatch) {
        const [, tbl, cname, cSql, rTbl, rSql, onDel, onUpd] = addFkMatch;
        const cols = cSql.split(',').map((s) => s.replace(/[`\s]/g, ''));
        const refCols = rSql.split(',').map((s) => s.replace(/[`\s]/g, ''));
        schema[tbl].foreignKeys.push({
          constraintName: cname,
          columns: cols,
          refTable: rTbl,
          refColumns: refCols,
          deleteRule: onDel.toUpperCase(),
          updateRule: onUpd.toUpperCase(),
        });
        eventLog.push(`ADD_FK:${tbl}.${cname}(ON_DEL=${onDel.toUpperCase()},ON_UPD=${onUpd.toUpperCase()})`);
        return [{ affectedRows: 0 }];
      }

      // NULL check query: SELECT COUNT(*) AS cnt FROM `tbl` WHERE ... IS NULL
      const nullCntMatch = normalized.match(/^SELECT COUNT\(\*\) AS cnt FROM `([^`]+)` WHERE (.+)$/i);
      if (nullCntMatch) {
        const [, tbl, pred] = nullCntMatch;
        const cols = [...pred.matchAll(/`([^`]+)` IS NULL/gi)].map((m) => m[1]);
        const cnt = schema[tbl].rows.filter((r) => cols.some((c) => r[c] === null || r[c] === undefined)).length;
        return [[{ cnt }]];
      }

      // Table row count: SELECT COUNT(*) AS cnt FROM `tbl`
      const rowCntMatch = normalized.match(/^SELECT COUNT\(\*\) AS cnt FROM `([^`]+)`$/i);
      if (rowCntMatch) {
        return [[{ cnt: schema[rowCntMatch[1]].rows.length }]];
      }

      // Duplicate detection query: SELECT ... COUNT(*) AS cnt FROM `tbl` ... GROUP BY ... HAVING COUNT(*) > 1
      const dupMatch = normalized.match(/^SELECT .+?, COUNT\(\*\) AS cnt FROM `([^`]+)`(?: WHERE (.+?))? GROUP BY (.+?) HAVING COUNT\(\*\) > 1$/i);
      if (dupMatch) {
        const [, tbl, whereSql, groupSql] = dupMatch;
        const cols = groupSql.split(',').map((s) => s.replace(/[`\s]/g, ''));
        let rows = schema[tbl].rows;
        if (whereSql) {
          const nonNullCols = [...whereSql.matchAll(/`([^`]+)` IS NOT NULL/gi)].map((m) => m[1]);
          rows = rows.filter((r) => nonNullCols.every((c) => r[c] !== null && r[c] !== undefined));
        }
        const counts = new Map();
        for (const r of rows) {
          const key = cols.map((c) => String(r[c])).join('||');
          counts.set(key, (counts.get(key) || 0) + 1);
        }
        const dups = [];
        for (const [k, cnt] of counts.entries()) {
          if (cnt > 1) dups.push({ key: k, cnt });
        }
        return [dups];
      }

      // Orphan reference detection query: LEFT JOIN
      const orphanMatch = normalized.match(/^SELECT COUNT\(\*\) AS cnt FROM `([^`]+)` c LEFT JOIN `([^`]+)` p ON (.+?) WHERE (.+)$/i);
      if (orphanMatch) {
        const [, childTbl, parentTbl, onSql] = orphanMatch;
        const pairs = [...onSql.matchAll(/c\.`([^`]+)` = p\.`([^`]+)`/gi)].map((m) => [m[1], m[2]]);
        let cnt = 0;
        for (const cr of schema[childTbl].rows) {
          if (pairs.some(([cc]) => cr[cc] === null || cr[cc] === undefined)) continue;
          const found = schema[parentTbl].rows.some((pr) => pairs.every(([cc, pc]) => cr[cc] === pr[pc]));
          if (!found) cnt++;
        }
        return [[{ cnt }]];
      }

      // Seed queries
      if (normalized === "SELECT district_id, district_name FROM districts WHERE district_id = 'nandurbar'") {
        return [schema.districts.rows.filter((d) => d.district_id === 'nandurbar')];
      }
      if (normalized.startsWith('DELETE FROM `')) {
        const m = normalized.match(/^DELETE FROM `([^`]+)`/);
        const tbl = m[1];
        schema[tbl].rows = schema[tbl].rows.filter(
          (r) => !((r.district_id === 'nandurbar' && ['AUDITED_PROCESSED', 'PLACEHOLDER'].includes(r.data_status)) || r.data_status === 'PLACEHOLDER')
        );
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('DELETE FROM talukas')) {
        schema.talukas.rows = schema.talukas.rows.filter(
          (t) => !(t.data_status === 'PLACEHOLDER' && t.district_id !== 'nandurbar' && !schema.villages.rows.some((v) => v.taluka_id === t.taluka_id))
        );
        return [{ affectedRows: 0 }];
      }
      if (normalized.startsWith("SELECT district_id FROM districts WHERE data_status = 'PLACEHOLDER'")) {
        return [schema.districts.rows.filter((d) => d.data_status === 'PLACEHOLDER' && d.district_id !== 'nandurbar')];
      }
      const childCheckMatch = normalized.match(/^SELECT COUNT\(\*\) AS c FROM `([^`]+)` WHERE district_id = \?$/);
      if (childCheckMatch) {
        return [[{ c: schema[childCheckMatch[1]].rows.filter((r) => r.district_id === params[0]).length }]];
      }
      if (normalized.startsWith("DELETE FROM districts WHERE district_id = ? AND data_status = 'PLACEHOLDER'")) {
        schema.districts.rows = schema.districts.rows.filter((d) => !(d.district_id === params[0] && d.data_status === 'PLACEHOLDER'));
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('INSERT INTO districts')) {
        const [id, name, code, lgd, div, reg, pop, tc, vc, status] = params;
        const idx = schema.districts.rows.findIndex((d) => d.district_id === id);
        const rec = { district_id: id, district_name: name, district_code: code, lgd_code: lgd, division: div, region_type: reg, population: pop, taluka_count: tc, village_count: vc, data_status: status };
        if (idx >= 0) schema.districts.rows[idx] = rec;
        else schema.districts.rows.push(rec);
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('INSERT INTO talukas')) {
        const [talId, distId, talName] = params;
        const idx = schema.talukas.rows.findIndex((t) => t.taluka_id === talId);
        const rec = { taluka_id: talId, district_id: distId, taluka_name: talName, data_status: 'AUDITED_PROCESSED' };
        if (idx >= 0) schema.talukas.rows[idx] = rec;
        else schema.talukas.rows.push(rec);
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('INSERT INTO villages')) {
        for (const row of params[0]) {
          schema.villages.rows.push({ village_code: row[0], district_id: row[1], taluka_id: row[2], data_status: row[10] });
        }
        return [{ affectedRows: params[0].length }];
      }
      if (normalized.startsWith('INSERT INTO education_data')) {
        schema.education_data.rows.push({ district_id: params[0], total_schools: params[2], data_status: 'AUDITED_PROCESSED' });
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('INSERT INTO healthcare_data')) {
        schema.healthcare_data.rows.push({ district_id: params[0], total_records: params[2], data_status: 'AUDITED_PROCESSED' });
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('INSERT INTO healthcare_facilities')) {
        schema.healthcare_facilities.rows.push({ sr_no: params[0], district_id: params[1], has_coordinates: params[10], data_status: 'AUDITED_PROCESSED' });
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('INSERT INTO water_data')) {
        schema.water_data.rows.push({ district_id: params[0], total_habitations: params[2], data_status: 'AUDITED_PROCESSED' });
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('INSERT INTO water_coverage_buckets')) {
        schema.water_coverage_buckets.rows.push({ district_id: params[0], bucket_key: params[1], data_status: 'AUDITED_PROCESSED' });
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('INSERT INTO road_network_summary')) {
        schema.road_network_summary.rows.push({ district_id: params[0], road_class: params[1], data_status: 'AUDITED_PROCESSED' });
        return [{ affectedRows: 1 }];
      }
      if (normalized.startsWith('INSERT INTO road_surface_summary')) {
        schema.road_surface_summary.rows.push({ district_id: params[0], surface_category: params[1], data_status: 'AUDITED_PROCESSED' });
        return [{ affectedRows: 1 }];
      }

      if (normalized.startsWith('SELECT COUNT(*) AS c FROM ')) {
        eventLog.push(`VERIFY:${normalized}`);
        if (normalized.includes('FROM districts')) {
          return [[{ c: schema.districts.rows.filter((d) => d.district_id === 'nandurbar' && d.lgd_code === 486 && d.data_status === 'AUDITED_PROCESSED').length }]];
        }
        if (normalized.includes('FROM villages')) {
          const cnt = schema.villages.rows.filter((r) => r.district_id === 'nandurbar' && r.data_status === 'AUDITED_PROCESSED').length;
          return [[{ c: tamperVillageCountOnSelect ? cnt - 1 : cnt }]];
        }
        if (normalized.includes('FROM healthcare_facilities') && normalized.includes('has_coordinates = 1')) {
          return [[{ c: schema.healthcare_facilities.rows.filter((r) => r.district_id === 'nandurbar' && r.has_coordinates === 1 && r.data_status === 'AUDITED_PROCESSED').length }]];
        }
        const tMatch = normalized.match(/FROM ([a-z_]+)/);
        return [[{ c: schema[tMatch[1]].rows.filter((r) => r.district_id === 'nandurbar' && r.data_status === 'AUDITED_PROCESSED').length }]];
      }

      throw new Error(`Unhandled SQL in strict engine: ${normalized}`);
    },
  };

  return conn;
}

async function runTests() {
  console.log('[Migration & Strict Schema Safety Suite] Running 9 compatibility & constraint tests...\n');

  // Test 1: Static schema.sql neutrality & constraint checks
  const schemaSql = fs.readFileSync(path.join(__dirname, 'database/schema.sql'), 'utf-8');
  assert.ok(!/\bDROP\s+TABLE\b/i.test(schemaSql));
  assert.ok(!/\bTRUNCATE\b/i.test(schemaSql));
  assert.ok(!/ON\s+DELETE\s+CASCADE/i.test(schemaSql));
  assert.equal((schemaSql.match(/FOREIGN\s+KEY\s*\(/gi) || []).length, 10);
  assert.equal((schemaSql.match(/REFERENCES\s+[a-z_]+\([a-z_]+\)\s+ON\s+DELETE\s+RESTRICT/gi) || []).length, 10);
  assert.ok(!/DEFAULT\s+(486|6|955|2099|1897|202|795|160|16|3009|361645|248313|'AUDITED_PROCESSED')/i.test(schemaSql));
  console.log('  PASS: Test 1 — schema.sql verified neutral (no Nandurbar defaults, 0 DROP/CASCADE, 10 RESTRICT FKs)');

  // Test 2: Populated legacy v1 DB upgrade + strict mode nullable-first + constraints + unrelated tables intact
  const db = createStrictLegacyDatabaseEngine();
  const migRes = await runSafeMigrations(db, 'sevagap_db');
  assert.equal(migRes.verifiedTables, 10);
  assert.ok(migRes.addedColumns.length > 90, 'Missing columns across all 10 tables added safely');
  assert.ok(migRes.enforcedColumns.includes('districts.data_status'));
  assert.ok(migRes.addedConstraints.includes('districts.UNIQUE(uq_district_code)'));
  assert.ok(migRes.addedConstraints.includes('districts.INDEX(idx_division)'));
  assert.ok(migRes.addedConstraints.includes('talukas.UNIQUE(uq_taluka_name)'));
  assert.ok(migRes.addedConstraints.includes('villages.FK(fk_village_district)'));
  assert.ok(migRes.addedConstraints.includes('healthcare_facilities.FK(fk_hfac_district)'));

  // Assert neutral defaults on legacy custom district row
  const customRow = db.state.schema.districts.rows.find((r) => r.district_id === 'custom-dist');
  assert.equal(customRow.lgd_code, null);
  assert.equal(customRow.taluka_count, null);
  assert.equal(customRow.village_count, null);
  assert.equal(customRow.data_status, 'UNKNOWN');

  // Assert unrelated app tables + CASCADE FKs remained 100% untouched!
  assert.equal(db.state.schema.app_sessions.foreignKeys[0].deleteRule, 'CASCADE');
  assert.equal(db.state.schema.app_org_members.foreignKeys[0].deleteRule, 'CASCADE');
  assert.deepEqual(db.state.schema.app_org_members.foreignKeys[0].columns, ['org_id', 'dept_id']);
  assert.ok(!db.state.eventLog.some((e) => e.includes('app_sessions') || e.includes('app_org_members')));
  console.log(`  PASS: Test 2 — Strict-mode nullable-first migration added ${migRes.addedColumns.length} cols & ${migRes.addedConstraints.length} constraints; unrelated CASCADE FKs untouched`);

  // Test 3: Project FK ON UPDATE rules preserved & composite project FK column order preserved
  const upgradedEd = migRes.upgradedForeignKeys.find((f) => f.table === 'education_data');
  const upgradedTal = migRes.upgradedForeignKeys.find((f) => f.table === 'talukas');
  assert.equal(upgradedEd.onUpdate, 'SET NULL', 'Original ON UPDATE SET NULL must be preserved');
  assert.equal(upgradedTal.onUpdate, 'NO ACTION', 'Original ON UPDATE NO ACTION must be preserved');

  // Test explicit 2-column composite CASCADE FK on a project table
  const compDb = createStrictLegacyDatabaseEngine();
  await runSafeMigrations(compDb, 'sevagap_db');
  compDb.state.schema.road_network_summary.foreignKeys.push({
    constraintName: 'fk_proj_composite_test',
    columns: ['district_id', 'road_class'],
    refTable: 'districts',
    refColumns: ['district_id', 'district_code'],
    deleteRule: 'CASCADE',
    updateRule: 'NO ACTION',
  });
  const compMig = await runSafeMigrations(compDb, 'sevagap_db');
  assert.equal(compMig.upgradedForeignKeys.length, 1);
  assert.deepEqual(compMig.upgradedForeignKeys[0].columns, ['district_id', 'road_class']);
  assert.deepEqual(compMig.upgradedForeignKeys[0].refColumns, ['district_id', 'district_code']);
  assert.equal(compMig.upgradedForeignKeys[0].onDelete, 'RESTRICT');
  assert.equal(compMig.upgradedForeignKeys[0].onUpdate, 'NO ACTION');
  console.log('  PASS: Test 3 — Composite project FK columns, ORDINAL_POSITION order, and original ON UPDATE rules preserved');

  // Test 4: Populated table missing required NOT NULL key (no safe backfill) aborts with zero data loss
  const badColDb = createStrictLegacyDatabaseEngine();
  badColDb.state.schema.healthcare_facilities.columns.delete('district_id');
  const beforeCount = badColDb.state.schema.healthcare_facilities.rows.length;
  await assert.rejects(() => runSafeMigrations(badColDb, 'sevagap_db'), /Unsafe migration aborted.*healthcare_facilities\.district_id/);
  assert.equal(badColDb.state.schema.healthcare_facilities.rows.length, beforeCount, 'No user rows deleted on abort');
  console.log('  PASS: Test 4 — Populated table missing non-backfillable NOT NULL column aborts safely without data loss');

  // Test 5: Existing duplicate values block UNIQUE constraint without deleting user records
  const dupDb = createStrictLegacyDatabaseEngine();
  dupDb.state.schema.talukas.rows.push({
    taluka_id: 'legacy-taluka-dup',
    district_id: 'custom-dist',
    taluka_name: 'Legacy Taluka',
    total_villages: 5,
    total_schools: 3,
  });
  await assert.rejects(() => runSafeMigrations(dupDb, 'sevagap_db'), /talukas.*duplicate key group/i);
  assert.equal(dupDb.state.schema.talukas.rows.length, 2, 'Duplicate rows left intact');
  console.log('  PASS: Test 5 — Existing duplicate values cleanly abort UNIQUE migration without deleting user rows');

  // Test 6: Existing orphan child rows block FOREIGN KEY creation without deleting user records
  const orphanDb = createStrictLegacyDatabaseEngine();
  orphanDb.state.schema.villages.rows.push({
    village_code: 999002,
    district_id: 'missing-ghost-district',
    taluka_id: 'legacy-taluka',
    taluka_name: 'Legacy Taluka',
    village_name_english: 'Orphan Village',
    matched_school_count: 0,
  });
  await assert.rejects(() => runSafeMigrations(orphanDb, 'sevagap_db'), /villages.*orphaned\/invalid reference/i);
  assert.equal(orphanDb.state.schema.villages.rows.length, 2, 'Orphan row left untouched');
  console.log('  PASS: Test 6 — Existing orphan child rows cleanly abort FOREIGN KEY migration without data loss');

  // Test 7: Malformed/unupgradable project FK constraint is explicitly reported and aborts
  const badFkDb = createStrictLegacyDatabaseEngine();
  badFkDb.state.schema.water_data.foreignKeys.push({
    constraintName: 'fk_corrupt_cascade',
    columns: ['district_id'],
    refTable: 'districts',
    refColumns: [], // Mismatched empty refColumns
    deleteRule: 'CASCADE',
    updateRule: 'CASCADE',
  });
  await assert.rejects(() => runSafeMigrations(badFkDb, 'sevagap_db'), /Failed to safely upgrade.*fk_corrupt_cascade.*incomplete metadata/);
  assert.equal(badFkDb.state.schema.water_data.foreignKeys.length, 1, 'Corrupt FK not blindly dropped');
  console.log('  PASS: Test 7 — Unupgradable project FK constraint explicitly reported and preserved safely');

  // Test 8: Controlled seeding after realistic migration preserves custom & UNKNOWN legacy rows
  // while safely cleaning up explicit orphan PLACEHOLDER districts + verifies BEFORE commit
  db.state.schema.districts.rows.push({
    district_id: 'orphan-placeholder',
    district_name: 'Orphan Placeholder',
    district_code: 'PH-01',
    division: 'Pune',
    data_status: 'PLACEHOLDER',
  });
  await assert.rejects(() => seedNandurbarDatabase({ existingConnection: db, confirmReplaceDataset: false }), /Controlled seeding aborted/);
  const seedCounts = await seedNandurbarDatabase({ existingConnection: db, confirmReplaceDataset: true });
  assert.equal(seedCounts.villages, 955);
  assert.equal(seedCounts.healthcare_facilities, 16);
  assert.equal(seedCounts.healthcare_mapped, 4);
  const commitIdx = db.state.eventLog.indexOf('COMMIT');
  const verifyIdxs = db.state.eventLog.map((e, i) => (e.startsWith('VERIFY:') ? i : -1)).filter((i) => i >= 0);
  assert.ok(verifyIdxs.length === 11 && verifyIdxs.every((i) => i < commitIdx), 'All verification checks must precede COMMIT');
  assert.ok(db.state.schema.districts.rows.some((r) => r.district_id === 'custom-dist'));
  assert.ok(db.state.schema.districts.rows.some((r) => r.district_id === 'pune'));
  assert.ok(db.state.schema.districts.rows.some((r) => r.district_id === 'solapur'), 'Legacy UNKNOWN district preserved (never assumed placeholder)');
  assert.ok(!db.state.schema.districts.rows.some((r) => r.district_id === 'orphan-placeholder'), 'Explicit orphan PLACEHOLDER district cleaned up');
  assert.ok(db.state.schema.talukas.rows.some((r) => r.taluka_id === 'legacy-taluka'), 'Custom taluka preserved');
  assert.ok(db.state.schema.villages.rows.some((r) => r.village_code === 999001), 'Custom village preserved');
  console.log('  PASS: Test 8 — Controlled seeding verified pre-commit; custom & UNKNOWN legacy rows preserved; orphan PLACEHOLDER cleaned');

  // Test 9: Verification mismatch rolls back cleanly without commit
  const failDb = createStrictLegacyDatabaseEngine({ tamperVillageCountOnSelect: true });
  await runSafeMigrations(failDb, 'sevagap_db');
  await assert.rejects(() => seedNandurbarDatabase({ existingConnection: failDb, confirmReplaceDataset: true }), /Pre-commit verification failed/);
  assert.equal(failDb.state.committed, false);
  assert.equal(failDb.state.rolledBack, true);
  console.log('  PASS: Test 9 — Pre-commit verification mismatch rolls back with zero partial seed committed');

  assert.equal(PROJECT_TABLES.length, 10);
  assert.equal(Object.keys(REQUIRED_SCHEMA_SPEC).length, 10);

  console.log('\n========================================');
  console.log('Migration & Strict DB Safety: 9 Passed, 0 Failed');
  console.log('========================================\n');
}

runTests().catch((err) => {
  console.error('\nMIGRATION TEST FAILED:', err);
  process.exit(1);
});
