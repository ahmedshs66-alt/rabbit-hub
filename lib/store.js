'use strict';
/**
 * Data layer.
 * Production: Postgres (Neon free tier via Vercel Marketplace) using DATABASE_URL.
 *   One generic table rh_rows(coll, id, data jsonb) — collections: users,
 *   sessions, movements, inventory, handovers, settings.
 * Dev fallback: a JSON file (data/db.json) when DATABASE_URL is not set.
 *   DEV ONLY — on Vercel without DATABASE_URL the filesystem is ephemeral,
 *   so data would be lost. The API reports storage mode in /api/health.
 */
const fs = require('fs');
const path = require('path');

const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
const mode = DATABASE_URL ? 'postgres' : 'file';

let pool = null;
let initPromise = null;

async function initPg() {
  if (!pool) {
    const { Pool } = require('pg');
    pool = new Pool({
      connectionString: DATABASE_URL,
      ssl: /sslmode=require|neon\.tech|supabase/.test(DATABASE_URL)
        ? { rejectUnauthorized: false }
        : undefined,
      max: 3,
    });
  }
  await pool.query(
    `CREATE TABLE IF NOT EXISTS rh_rows (
       coll text NOT NULL,
       id text NOT NULL,
       data jsonb NOT NULL,
       created_at timestamptz NOT NULL DEFAULT now(),
       PRIMARY KEY (coll, id)
     )`
  );
  await pool.query('CREATE INDEX IF NOT EXISTS rh_rows_coll_idx ON rh_rows (coll, created_at)');
}

function init() {
  if (!initPromise) {
    initPromise = mode === 'postgres' ? initPg() : Promise.resolve();
  }
  return initPromise;
}

// ---------- file backend (dev only) ----------
const DATA_DIR = process.env.RH_DATA_DIR || path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');
let fileState = null;

function loadFile() {
  if (fileState) return fileState;
  try {
    fileState = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    fileState = {};
  }
  return fileState;
}
function saveFile() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(fileState));
  fs.renameSync(tmp, DATA_FILE);
}

// ---------- generic collection API ----------
async function list(coll) {
  await init();
  if (mode === 'postgres') {
    const { rows } = await pool.query(
      'SELECT data FROM rh_rows WHERE coll = $1 ORDER BY created_at ASC',
      [coll]
    );
    return rows.map((r) => r.data);
  }
  return Object.values(loadFile()[coll] || {});
}

async function get(coll, id) {
  await init();
  if (mode === 'postgres') {
    const { rows } = await pool.query(
      'SELECT data FROM rh_rows WHERE coll = $1 AND id = $2',
      [coll, id]
    );
    return rows[0] ? rows[0].data : null;
  }
  return (loadFile()[coll] || {})[id] || null;
}

async function put(coll, row) {
  await init();
  if (mode === 'postgres') {
    await pool.query(
      `INSERT INTO rh_rows (coll, id, data) VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (coll, id) DO UPDATE SET data = EXCLUDED.data`,
      [coll, row.id, JSON.stringify(row)]
    );
    return row;
  }
  const s = loadFile();
  s[coll] = s[coll] || {};
  s[coll][row.id] = row;
  saveFile();
  return row;
}

async function remove(coll, id) {
  await init();
  if (mode === 'postgres') {
    await pool.query('DELETE FROM rh_rows WHERE coll = $1 AND id = $2', [coll, id]);
    return;
  }
  const s = loadFile();
  if (s[coll]) delete s[coll][id];
  saveFile();
}

module.exports = { list, get, put, remove, mode };
