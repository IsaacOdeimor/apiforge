/**
 * Request Executor
 *
 * Handles:
 * - Variable interpolation from active environment
 * - Auth header injection
 * - Request chaining (use response from prev request as input)
 * - History recording
 * - TypeScript type generation from JSON responses
 */

import { nanoid } from 'nanoid'
import { getDb } from './db'
import { resolveVariables } from './environments'
import type { ExecuteRequestPayload, ExecuteResponse, KeyValuePair, RequestHistory } from '../types'
import type { Environment } from '../types'

export async function executeRequest(
  payload: ExecuteRequestPayload,
  env: Environment | null
): Promise<ExecuteResponse> {
  const start = Date.now()

  // Resolve environment variables
  const url = resolveVariables(payload.url, env)
  const headers: Record<string, string> = {}

  // Build headers from KeyValuePair[]
  for (const h of payload.headers) {
    if (h.enabled && h.key) {
      headers[resolveVariables(h.key, env)] = resolveVariables(h.value, env)
    }
  }

  // Inject auth
  if (payload.authType === 'bearer') {
    const token = resolveVariables(payload.authConfig.token ?? '', env)
    if (token) headers['Authorization'] = `Bearer ${token}`
  } else if (payload.authType === 'basic') {
    const user = resolveVariables(payload.authConfig.username ?? '', env)
    const pass = resolveVariables(payload.authConfig.password ?? '', env)
    if (user && pass) {
      headers['Authorization'] = `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`
    }
  } else if (payload.authType === 'api-key') {
    const key = resolveVariables(payload.authConfig.key ?? '', env)
    const value = resolveVariables(payload.authConfig.value ?? '', env)
    const placement = payload.authConfig.placement ?? 'header'
    if (key && value && placement === 'header') {
      headers[key] = value
    }
  }

  // Build query string
  const finalUrl = new URL(url.startsWith('http') ? url : `https://${url}`)
  for (const q of payload.queryParams) {
    if (q.enabled && q.key) {
      finalUrl.searchParams.set(
        resolveVariables(q.key, env),
        resolveVariables(q.value, env)
      )
    }
  }

  // Build body
  let bodyContent: BodyInit | undefined
  if (payload.body.type !== 'none' && payload.method !== 'GET' && payload.method !== 'HEAD') {
    const content = resolveVariables(payload.body.content, env)

    if (payload.body.type === 'json') {
      headers['Content-Type'] = 'application/json'
      bodyContent = content
    } else if (payload.body.type === 'form-data') {
      const form = new FormData()
      try {
        const parsed = JSON.parse(content) as Array<{ key: string; value: string }>
        for (const { key, value } of parsed) {
          form.append(key, value)
        }
        bodyContent = form
      } catch {
        bodyContent = content
      }
    } else if (payload.body.type === 'x-www-form-urlencoded') {
      headers['Content-Type'] = 'application/x-www-form-urlencoded'
      bodyContent = content
    } else {
      bodyContent = content
    }
  }

  // Execute
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 30000)

    const fetchRes = await fetch(finalUrl.toString(), {
      method: payload.method,
      headers,
      body: bodyContent,
      signal: controller.signal,
      redirect: 'follow',
    })

    clearTimeout(timeoutId)
    const durationMs = Date.now() - start

    const responseBody = await fetchRes.text()
    const size = new TextEncoder().encode(responseBody).length
    const contentType = fetchRes.headers.get('content-type') ?? ''

    const responseHeaders: Record<string, string> = {}
    fetchRes.headers.forEach((v, k) => {
      responseHeaders[k] = v
    })

    // Try to generate TypeScript types from JSON response
    let generatedTypes: string | undefined
    if (contentType.includes('application/json') || contentType.includes('json')) {
      try {
        const parsed = JSON.parse(responseBody)
        generatedTypes = generateTypeScriptTypes(parsed, 'ResponseBody')
      } catch {
        // not valid JSON
      }
    }

    const response: ExecuteResponse = {
      status: fetchRes.status,
      statusText: fetchRes.statusText,
      headers: responseHeaders,
      body: responseBody,
      durationMs,
      size,
      contentType,
      generatedTypes,
    }

    // Save to history
    saveHistory({
      id: nanoid(),
      requestId: null,
      method: payload.method,
      url: finalUrl.toString(),
      requestHeaders: JSON.stringify(headers),
      requestBody: payload.body.content ?? '',
      responseStatus: fetchRes.status,
      responseHeaders: JSON.stringify(responseHeaders),
      responseBody,
      responseDurationMs: durationMs,
      responseSize: size,
      executedAt: new Date().toISOString(),
    })

    return response
  } catch (error) {
    const durationMs = Date.now() - start
    const errorMsg = error instanceof Error ? error.message : String(error)

    return {
      status: 0,
      statusText: 'Network Error',
      headers: {},
      body: '',
      durationMs,
      size: 0,
      contentType: '',
      error: errorMsg,
    }
  }
}

// ----- TypeScript Type Generator -----

export function generateTypeScriptTypes(value: unknown, name = 'Root'): string {
  const lines: string[] = []
  const seen = new Set<string>()

  function inferType(val: unknown, typeName: string): string {
    if (val === null) return 'null'
    if (Array.isArray(val)) {
      if (val.length === 0) return 'unknown[]'
      const innerType = inferType(val[0], typeName + 'Item')
      return `${innerType}[]`
    }
    if (typeof val === 'object') {
      const iName = typeName
      if (seen.has(iName)) return iName
      seen.add(iName)

      const props = Object.entries(val as Record<string, unknown>)
        .map(([k, v]) => {
          const propTypeName = iName + capitalize(k)
          const propType = inferType(v, propTypeName)
          return `  ${k}: ${propType}`
        })
        .join('\n')

      lines.push(`export interface ${iName} {\n${props}\n}`)
      return iName
    }
    if (typeof val === 'number') return Number.isInteger(val) ? 'number' : 'number'
    if (typeof val === 'boolean') return 'boolean'
    return 'string'
  }

  inferType(value, name)
  return lines.join('\n\n')
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// ----- Code Snippet Generators -----

export function generateCurlSnippet(payload: ExecuteRequestPayload): string {
  const parts = [`curl -X ${payload.method}`]

  // Headers
  for (const h of payload.headers) {
    if (h.enabled && h.key) {
      parts.push(`  -H '${h.key}: ${h.value}'`)
    }
  }

  // Auth
  if (payload.authType === 'bearer' && payload.authConfig.token) {
    parts.push(`  -H 'Authorization: Bearer ${payload.authConfig.token}'`)
  } else if (payload.authType === 'basic') {
    parts.push(`  -u '${payload.authConfig.username}:${payload.authConfig.password}'`)
  }

  // Body
  if (payload.body.type === 'json' && payload.body.content) {
    parts.push(`  -H 'Content-Type: application/json'`)
    parts.push(`  -d '${payload.body.content.replace(/'/g, "\\'")}'`)
  }

  // URL with query params
  let url = payload.url
  const enabledParams = payload.queryParams.filter((q) => q.enabled && q.key)
  if (enabledParams.length > 0) {
    const qs = enabledParams.map((q) => `${q.key}=${q.value}`).join('&')
    url += (url.includes('?') ? '&' : '?') + qs
  }

  parts.push(`  '${url}'`)

  return parts.join(' \\\n')
}

export function generateFetchSnippet(payload: ExecuteRequestPayload): string {
  const headers: Record<string, string> = {}

  for (const h of payload.headers) {
    if (h.enabled && h.key) headers[h.key] = h.value
  }

  if (payload.authType === 'bearer' && payload.authConfig.token) {
    headers['Authorization'] = `Bearer ${payload.authConfig.token}`
  }

  if (payload.body.type === 'json') {
    headers['Content-Type'] = 'application/json'
  }

  const fetchOptions: Record<string, unknown> = {
    method: payload.method,
    headers,
  }

  if (payload.body.type !== 'none' && payload.body.content) {
    fetchOptions.body = payload.body.type === 'json' ? payload.body.content : `'${payload.body.content}'`
  }

  let url = payload.url
  const enabledParams = payload.queryParams.filter((q) => q.enabled && q.key)
  if (enabledParams.length > 0) {
    const qs = enabledParams.map((q) => `${encodeURIComponent(q.key)}=${encodeURIComponent(q.value)}`).join('&')
    url += (url.includes('?') ? '&' : '?') + qs
  }

  return `const response = await fetch('${url}', ${JSON.stringify(fetchOptions, null, 2)})

const data = await response.json()
console.log(data)`
}

export function generateAxiosSnippet(payload: ExecuteRequestPayload): string {
  const config: Record<string, unknown> = {
    method: payload.method.toLowerCase(),
    url: payload.url,
  }

  const headers: Record<string, string> = {}
  for (const h of payload.headers) {
    if (h.enabled && h.key) headers[h.key] = h.value
  }

  if (payload.authType === 'bearer' && payload.authConfig.token) {
    headers['Authorization'] = `Bearer ${payload.authConfig.token}`
  }

  if (Object.keys(headers).length > 0) config.headers = headers

  const params: Record<string, string> = {}
  for (const q of payload.queryParams) {
    if (q.enabled && q.key) params[q.key] = q.value
  }
  if (Object.keys(params).length > 0) config.params = params

  if (payload.body.type === 'json' && payload.body.content) {
    try {
      config.data = JSON.parse(payload.body.content)
    } catch {
      config.data = payload.body.content
    }
  }

  return `import axios from 'axios'

const response = await axios(${JSON.stringify(config, null, 2)})
console.log(response.data)`
}

// ----- History -----

function saveHistory(h: RequestHistory): void {
  try {
    const db = getDb()
    db.prepare(`
      INSERT INTO request_history (id, request_id, method, url, request_headers, request_body, response_status, response_headers, response_body, response_duration_ms, response_size, executed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      h.id, h.requestId, h.method, h.url, h.requestHeaders, h.requestBody,
      h.responseStatus, h.responseHeaders, h.responseBody,
      h.responseDurationMs, h.responseSize, h.executedAt
    )
  } catch { /* non-critical */ }
}

export function getHistory(limit = 50): RequestHistory[] {
  const db = getDb()
  const rows = db.prepare(`
    SELECT * FROM request_history ORDER BY executed_at DESC LIMIT ?
  `).all(limit) as Array<Record<string, unknown>>

  return rows.map((r) => ({
    id: String(r.id),
    requestId: r.request_id ? String(r.request_id) : null,
    method: String(r.method) as RequestHistory['method'],
    url: String(r.url),
    requestHeaders: String(r.request_headers ?? '{}'),
    requestBody: String(r.request_body ?? ''),
    responseStatus: Number(r.response_status ?? 0),
    responseHeaders: String(r.response_headers ?? '{}'),
    responseBody: String(r.response_body ?? ''),
    responseDurationMs: Number(r.response_duration_ms ?? 0),
    responseSize: Number(r.response_size ?? 0),
    executedAt: String(r.executed_at),
  }))
}
