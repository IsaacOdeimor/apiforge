import { nanoid } from 'nanoid'
import { getDb } from './db'
import type { Environment, KeyValuePair } from '../types'

export function getAllEnvironments(): Environment[] {
  const db = getDb()
  const rows = db.prepare(`SELECT * FROM environments ORDER BY created_at ASC`).all() as Array<Record<string, unknown>>
  return rows.map(deserialize)
}

export function getActiveEnvironment(): Environment | null {
  const db = getDb()
  const row = db.prepare(`SELECT * FROM environments WHERE is_active = 1 LIMIT 1`).get() as Record<string, unknown> | undefined
  if (!row) return null
  return deserialize(row)
}

export function createEnvironment(name: string, variables: KeyValuePair[] = []): Environment {
  const db = getDb()
  const id = nanoid()
  const now = new Date().toISOString()
  db.prepare(`
    INSERT INTO environments (id, name, variables, is_active, created_at)
    VALUES (?, ?, ?, 0, ?)
  `).run(id, name, JSON.stringify(variables), now)
  return { id, name, variables, isActive: false, createdAt: now }
}

export function updateEnvironment(id: string, name: string, variables: KeyValuePair[]): void {
  getDb().prepare(`
    UPDATE environments SET name = ?, variables = ? WHERE id = ?
  `).run(name, JSON.stringify(variables), id)
}

export function setActiveEnvironment(id: string): void {
  const db = getDb()
  db.prepare(`UPDATE environments SET is_active = 0`).run()
  db.prepare(`UPDATE environments SET is_active = 1 WHERE id = ?`).run(id)
}

export function deleteEnvironment(id: string): void {
  getDb().prepare(`DELETE FROM environments WHERE id = ?`).run(id)
}

export function resolveVariables(text: string, env: Environment | null): string {
  if (!env) return text
  let result = text
  for (const v of env.variables) {
    if (v.enabled) {
      result = result.replaceAll(`{{${v.key}}}`, v.value)
    }
  }
  return result
}

function deserialize(row: Record<string, unknown>): Environment {
  return {
    id: String(row.id),
    name: String(row.name),
    variables: JSON.parse(String(row.variables ?? '[]')) as KeyValuePair[],
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
  }
}
