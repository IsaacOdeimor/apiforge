export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS'

export interface KeyValuePair {
  id: string
  key: string
  value: string
  enabled: boolean
  description?: string
}

export interface RequestBody {
  type: 'none' | 'json' | 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary'
  content: string
}

export interface ApiRequest {
  id: string
  collectionId: string
  name: string
  method: HttpMethod
  url: string
  headers: KeyValuePair[]
  queryParams: KeyValuePair[]
  body: RequestBody
  authType: 'none' | 'bearer' | 'basic' | 'api-key'
  authConfig: Record<string, string>
  description: string
  createdAt: string
  updatedAt: string
  order: number
  // Chain config: use response from another request as input
  chainConfig?: ChainConfig
}

export interface ChainConfig {
  enabled: boolean
  sourceRequestId: string
  jsonPath: string // e.g. "$.data.token"
  targetField: 'header' | 'body' | 'query'
  targetKey: string
}

export interface Collection {
  id: string
  name: string
  description: string
  createdAt: string
  updatedAt: string
  requestCount?: number
}

export interface Environment {
  id: string
  name: string
  variables: KeyValuePair[]
  isActive: boolean
  createdAt: string
}

export interface RequestHistory {
  id: string
  requestId: string | null
  method: HttpMethod
  url: string
  requestHeaders: string // JSON
  requestBody: string
  responseStatus: number
  responseHeaders: string // JSON
  responseBody: string
  responseDurationMs: number
  responseSize: number
  executedAt: string
}

export interface ExecuteRequestPayload {
  method: HttpMethod
  url: string
  headers: KeyValuePair[]
  queryParams: KeyValuePair[]
  body: RequestBody
  authType: string
  authConfig: Record<string, string>
  environmentId?: string
}

export interface ExecuteResponse {
  status: number
  statusText: string
  headers: Record<string, string>
  body: string
  durationMs: number
  size: number
  contentType: string
  error?: string
  generatedTypes?: string
}

export interface TypesResult {
  typescript: string
  error?: string
}
