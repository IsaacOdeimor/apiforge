import { nanoid } from 'nanoid'
import { getDb } from './db'
import type { Collection, ApiRequest } from '../types'

// ----- Collections -----

export function getAllCollections(): Collection[] {
  const db = getDb()
  const rows = db.prepare(`
    SELECT c.*, COUNT(r.id) as request_count
    FROM collections c
    LEFT JOIN requests r ON r.collection_id = c.id
    GROUP BY c.id
    ORDER BY c.updated_at DESC
  `).all() as Array<Record<string, unknown>>

  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    description: String(r.description ?? ''),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
    requestCount: Number(r.request_count),
  }))
}

export function getCollection(id: string): Collection | null {
  const db = getDb()
  const row = db.prepare(`SELECT * FROM collections WHERE id = ?`).get(id) as Record<string, unknown> | undefined
  if (!row) return null
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description ?? ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }
}

export function createCollection(name: string, description = ''): Collection {
  const db = getDb()
  const id = nanoid()
  const now = new Date().toISOString()

  db.prepare(`
    INSERT INTO collections (id, name, description, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, name, description, now, now)

  return { id, name, description, createdAt: now, updatedAt: now }
}

export function updateCollection(id: string, name: string, description: string): void {
  const db = getDb()
  db.prepare(`
    UPDATE collections SET name = ?, description = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(name, description, id)
}

export function deleteCollection(id: string): void {
  getDb().prepare(`DELETE FROM collections WHERE id = ?`).run(id)
}

// ----- Requests -----

export function getCollectionRequests(collectionId: string): ApiRequest[] {
  const db = getDb()
  const rows = db.prepare(`
    SELECT * FROM requests WHERE collection_id = ? ORDER BY sort_order ASC, created_at ASC
  `).all(collectionId) as Array<Record<string, unknown>>

  return rows.map(deserializeRequest)
}

export function getRequest(id: string): ApiRequest | null {
  const db = getDb()
  const row = db.prepare(`SELECT * FROM requests WHERE id = ?`).get(id) as Record<string, unknown> | undefined
  if (!row) return null
  return deserializeRequest(row)
}

export function createRequest(collectionId: string, partial: Partial<ApiRequest> = {}): ApiRequest {
  const db = getDb()
  const id = nanoid()
  const now = new Date().toISOString()

  const req: ApiRequest = {
    id,
    collectionId,
    name: partial.name ?? 'New Request',
    method: partial.method ?? 'GET',
    url: partial.url ?? '',
    headers: partial.headers ?? [],
    queryParams: partial.queryParams ?? [],
    body: partial.body ?? { type: 'none', content: '' },
    authType: partial.authType ?? 'none',
    authConfig: partial.authConfig ?? {},
    description: partial.description ?? '',
    createdAt: now,
    updatedAt: now,
    order: partial.order ?? 0,
    chainConfig: partial.chainConfig,
  }

  db.prepare(`
    INSERT INTO requests (id, collection_id, name, method, url, headers, query_params, body, auth_type, auth_config, description, chain_config, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    req.id, req.collectionId, req.name, req.method, req.url,
    JSON.stringify(req.headers), JSON.stringify(req.queryParams),
    JSON.stringify(req.body), req.authType, JSON.stringify(req.authConfig),
    req.description, req.chainConfig ? JSON.stringify(req.chainConfig) : null,
    req.order, req.createdAt, req.updatedAt
  )

  return req
}

export function updateRequest(id: string, updates: Partial<ApiRequest>): void {
  const db = getDb()
  const existing = getRequest(id)
  if (!existing) return

  const merged = { ...existing, ...updates }

  db.prepare(`
    UPDATE requests SET
      name = ?, method = ?, url = ?, headers = ?, query_params = ?,
      body = ?, auth_type = ?, auth_config = ?, description = ?,
      chain_config = ?, sort_order = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    merged.name, merged.method, merged.url,
    JSON.stringify(merged.headers), JSON.stringify(merged.queryParams),
    JSON.stringify(merged.body), merged.authType, JSON.stringify(merged.authConfig),
    merged.description, merged.chainConfig ? JSON.stringify(merged.chainConfig) : null,
    merged.order, id
  )
}

export function deleteRequest(id: string): void {
  getDb().prepare(`DELETE FROM requests WHERE id = ?`).run(id)
}

function deserializeRequest(row: Record<string, unknown>): ApiRequest {
  return {
    id: String(row.id),
    collectionId: String(row.collection_id),
    name: String(row.name),
    method: String(row.method) as ApiRequest['method'],
    url: String(row.url ?? ''),
    headers: JSON.parse(String(row.headers ?? '[]')),
    queryParams: JSON.parse(String(row.query_params ?? '[]')),
    body: JSON.parse(String(row.body ?? '{"type":"none","content":""}')),
    authType: String(row.auth_type ?? 'none') as ApiRequest['authType'],
    authConfig: JSON.parse(String(row.auth_config ?? '{}')),
    description: String(row.description ?? ''),
    chainConfig: row.chain_config ? JSON.parse(String(row.chain_config)) : undefined,
    order: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  }
}
