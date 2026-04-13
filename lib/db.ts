import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const DB_DIR = path.join(process.cwd(), 'data')
const DB_PATH = path.join(DB_DIR, 'apiforge.db')

let db: Database.Database | null = null

export function getDb(): Database.Database {
  if (db) return db

  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true })

  db = new Database(DB_PATH)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  db.exec(`
    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      collection_id TEXT NOT NULL,
      name TEXT NOT NULL,
      method TEXT NOT NULL DEFAULT 'GET',
      url TEXT NOT NULL DEFAULT '',
      headers TEXT NOT NULL DEFAULT '[]',
      query_params TEXT NOT NULL DEFAULT '[]',
      body TEXT NOT NULL DEFAULT '{"type":"none","content":""}',
      auth_type TEXT NOT NULL DEFAULT 'none',
      auth_config TEXT NOT NULL DEFAULT '{}',
      description TEXT DEFAULT '',
      chain_config TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_requests_collection ON requests(collection_id);

    CREATE TABLE IF NOT EXISTS environments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      variables TEXT NOT NULL DEFAULT '[]',
      is_active INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS request_history (
      id TEXT PRIMARY KEY,
      request_id TEXT,
      method TEXT NOT NULL,
      url TEXT NOT NULL,
      request_headers TEXT DEFAULT '{}',
      request_body TEXT DEFAULT '',
      response_status INTEGER,
      response_headers TEXT DEFAULT '{}',
      response_body TEXT DEFAULT '',
      response_duration_ms INTEGER DEFAULT 0,
      response_size INTEGER DEFAULT 0,
      executed_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_history_executed ON request_history(executed_at DESC);
  `)

  return db
}
