'use client'

import { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import {
  Navbar,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  Chip,
  Select,
  SelectItem,
  Tabs,
  Tab,
  Tooltip,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Spinner,
  Link,
} from '@heroui/react'
import type {
  Collection,
  ApiRequest,
  ExecuteResponse,
  KeyValuePair,
  HttpMethod,
  Environment,
} from '../types'
import { nanoid } from 'nanoid'

// Monaco Editor - loaded dynamically (no SSR)
const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false })

// ----- Constants -----
const HTTP_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']

const METHOD_COLORS: Record<HttpMethod, 'success' | 'primary' | 'warning' | 'secondary' | 'danger' | 'default'> = {
  GET: 'success',
  POST: 'primary',
  PUT: 'warning',
  PATCH: 'secondary',
  DELETE: 'danger',
  HEAD: 'default',
  OPTIONS: 'default',
}

// ----- Key-Value Editor Component -----
function KVEditor({
  pairs,
  onChange,
  placeholder = { key: 'Key', value: 'Value' },
}: {
  pairs: KeyValuePair[]
  onChange: (pairs: KeyValuePair[]) => void
  placeholder?: { key: string; value: string }
}) {
  const addRow = () =>
    onChange([...pairs, { id: nanoid(), key: '', value: '', enabled: true }])

  const updateRow = (id: string, field: 'key' | 'value' | 'enabled', val: string | boolean) =>
    onChange(pairs.map((p) => (p.id === id ? { ...p, [field]: val } : p)))

  const removeRow = (id: string) => onChange(pairs.filter((p) => p.id !== id))

  return (
    <div className="flex flex-col gap-1">
      {pairs.map((pair) => (
        <div key={pair.id} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={pair.enabled}
            onChange={(e) => updateRow(pair.id, 'enabled', e.target.checked)}
            className="rounded"
          />
          <Input
            size="sm"
            placeholder={placeholder.key}
            value={pair.key}
            onChange={(e) => updateRow(pair.id, 'key', e.target.value)}
            classNames={{ inputWrapper: 'h-8' }}
          />
          <Input
            size="sm"
            placeholder={placeholder.value}
            value={pair.value}
            onChange={(e) => updateRow(pair.id, 'value', e.target.value)}
            classNames={{ inputWrapper: 'h-8' }}
          />
          <Button
            size="sm"
            variant="light"
            color="danger"
            isIconOnly
            onPress={() => removeRow(pair.id)}
            className="min-w-unit-8 w-8 h-8"
          >
            ×
          </Button>
        </div>
      ))}
      <Button size="sm" variant="flat" onPress={addRow} className="self-start mt-1">
        + Add
      </Button>
    </div>
  )
}

// ----- Status Badge -----
function StatusBadge({ status }: { status: number }) {
  const color = status >= 200 && status < 300 ? 'success' : status >= 400 ? 'danger' : status >= 300 ? 'warning' : 'default'
  return (
    <Chip size="sm" color={color} variant="flat">
      {status || '—'}
    </Chip>
  )
}

// ----- Sidebar item -----
function RequestItem({
  req,
  isActive,
  onSelect,
}: {
  req: ApiRequest
  isActive: boolean
  onSelect: () => void
}) {
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left px-3 py-2 rounded-lg flex items-center gap-2 hover:bg-content2 transition-colors ${
        isActive ? 'bg-content2 border border-primary/30' : ''
      }`}
    >
      <Chip size="sm" color={METHOD_COLORS[req.method]} variant="flat" className="text-xs min-w-[52px] text-center">
        {req.method}
      </Chip>
      <span className="text-sm text-foreground truncate">{req.name}</span>
    </button>
  )
}

// ----- Main App -----
export default function ApiForge() {
  const [collections, setCollections] = useState<Collection[]>([])
  const [activeCollection, setActiveCollection] = useState<(Collection & { requests: ApiRequest[] }) | null>(null)
  const [activeRequest, setActiveRequest] = useState<ApiRequest | null>(null)
  const [environments, setEnvironments] = useState<Environment[]>([])
  const [response, setResponse] = useState<ExecuteResponse | null>(null)
  const [executing, setExecuting] = useState(false)
  const [responseTab, setResponseTab] = useState('body')
  const [requestTab, setRequestTab] = useState('params')
  const [snippetFormat, setSnippetFormat] = useState<'curl' | 'fetch' | 'axios'>('curl')
  const [snippet, setSnippet] = useState<string | null>(null)
  const [newColName, setNewColName] = useState('')

  const { isOpen: isNewColOpen, onOpen: openNewCol, onOpenChange: onNewColChange } = useDisclosure()
  const { isOpen: isSnippetOpen, onOpen: openSnippet, onOpenChange: onSnippetChange } = useDisclosure()
  const { isOpen: isEnvOpen, onOpen: openEnv, onOpenChange: onEnvChange } = useDisclosure()

  // Load collections
  const loadCollections = useCallback(async () => {
    const res = await fetch('/api/collections')
    if (res.ok) setCollections(await res.json())
  }, [])

  const loadEnvironments = useCallback(async () => {
    const res = await fetch('/api/environments')
    if (res.ok) setEnvironments(await res.json())
  }, [])

  useEffect(() => {
    loadCollections()
    loadEnvironments()
  }, [loadCollections, loadEnvironments])

  // Load collection with requests
  const selectCollection = async (col: Collection) => {
    const res = await fetch(`/api/collections/${col.id}`)
    if (res.ok) {
      const data = await res.json()
      setActiveCollection(data)
      setActiveRequest(null)
      setResponse(null)
    }
  }

  // Create collection
  const createCollection = async () => {
    if (!newColName.trim()) return
    const res = await fetch('/api/collections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newColName.trim() }),
    })
    if (res.ok) {
      await loadCollections()
      setNewColName('')
      onNewColChange()
    }
  }

  // Create request in active collection
  const createRequest = async () => {
    if (!activeCollection) return
    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collectionId: activeCollection.id, name: 'New Request', method: 'GET', url: '' }),
    })
    if (res.ok) {
      const newReq = await res.json()
      await selectCollection(activeCollection)
      setActiveRequest(newReq)
    }
  }

  // Update active request field
  const updateActiveRequest = (updates: Partial<ApiRequest>) => {
    if (!activeRequest) return
    const updated = { ...activeRequest, ...updates }
    setActiveRequest(updated)
    // Debounced save
    setTimeout(() => {
      fetch(`/api/requests/${updated.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      })
    }, 500)
  }

  // Execute request
  const executeRequest = async () => {
    if (!activeRequest) return
    setExecuting(true)
    setResponse(null)

    try {
      const res = await fetch('/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: activeRequest.method,
          url: activeRequest.url,
          headers: activeRequest.headers,
          queryParams: activeRequest.queryParams,
          body: activeRequest.body,
          authType: activeRequest.authType,
          authConfig: activeRequest.authConfig,
        }),
      })
      const data: ExecuteResponse = await res.json()
      setResponse(data)
      setResponseTab('body')
    } finally {
      setExecuting(false)
    }
  }

  // Generate code snippet
  const generateSnippet = async (format: 'curl' | 'fetch' | 'axios') => {
    if (!activeRequest) return
    setSnippetFormat(format)
    const res = await fetch('/api/snippets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payload: {
          method: activeRequest.method,
          url: activeRequest.url,
          headers: activeRequest.headers,
          queryParams: activeRequest.queryParams,
          body: activeRequest.body,
          authType: activeRequest.authType,
          authConfig: activeRequest.authConfig,
        },
        format,
      }),
    })
    if (res.ok) {
      const { snippet } = await res.json()
      setSnippet(snippet)
      openSnippet()
    }
  }

  // Pretty-print JSON response
  const prettyBody = (() => {
    if (!response?.body) return ''
    if (response.contentType?.includes('json')) {
      try {
        return JSON.stringify(JSON.parse(response.body), null, 2)
      } catch {
        return response.body
      }
    }
    return response.body
  })()

  const responseLanguage = response?.contentType?.includes('json') ? 'json' : response?.contentType?.includes('html') ? 'html' : 'text'

  const activeEnv = environments.find((e) => e.isActive)

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      {/* Top Navbar */}
      <Navbar isBordered maxWidth="full" className="bg-content1 h-12 min-h-12 shrink-0">
        <NavbarBrand>
          <div className="flex items-center gap-2">
            <span className="text-xl">⚡</span>
            <p className="font-bold text-foreground text-lg">APIForge</p>
          </div>
        </NavbarBrand>
        <NavbarContent justify="center">
          {activeEnv && (
            <NavbarItem>
              <Chip size="sm" color="success" variant="flat">
                🌍 {activeEnv.name}
              </Chip>
            </NavbarItem>
          )}
        </NavbarContent>
        <NavbarContent justify="end">
          <NavbarItem>
            <Button size="sm" variant="flat" onPress={openEnv}>
              🌍 Environments
            </Button>
          </NavbarItem>
          <NavbarItem>
            <Link isExternal href="https://github.com/IsaacOdeimor/apiforge" size="sm" color="foreground">
              GitHub
            </Link>
          </NavbarItem>
        </NavbarContent>
      </Navbar>

      {/* Main layout: Sidebar | Request Builder | Response */}
      <div className="flex flex-1 overflow-hidden">

        {/* ===== LEFT SIDEBAR: Collections ===== */}
        <div className="w-64 bg-content1 border-r border-divider flex flex-col overflow-hidden shrink-0">
          <div className="flex items-center justify-between px-3 py-2 border-b border-divider">
            <span className="text-sm font-semibold text-foreground">Collections</span>
            <Tooltip content="New Collection">
              <Button size="sm" variant="flat" color="primary" isIconOnly onPress={openNewCol} className="w-7 h-7 min-w-unit-7">
                +
              </Button>
            </Tooltip>
          </div>

          {/* Collection list */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {collections.length === 0 && (
              <p className="text-default-400 text-xs text-center py-6 px-2">
                No collections yet. Click + to create one.
              </p>
            )}
            {collections.map((col) => (
              <div key={col.id}>
                <button
                  onClick={() => selectCollection(col)}
                  className={`w-full text-left px-2 py-1.5 rounded-lg hover:bg-content2 transition-colors ${
                    activeCollection?.id === col.id ? 'bg-content2' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground truncate">📁 {col.name}</span>
                    <Chip size="sm" variant="flat" className="text-xs shrink-0">
                      {col.requestCount ?? 0}
                    </Chip>
                  </div>
                </button>

                {/* Requests for this collection */}
                {activeCollection?.id === col.id && (
                  <div className="ml-2 mt-1 space-y-1">
                    {activeCollection.requests.map((req) => (
                      <RequestItem
                        key={req.id}
                        req={req}
                        isActive={activeRequest?.id === req.id}
                        onSelect={() => setActiveRequest(req)}
                      />
                    ))}
                    <button
                      onClick={createRequest}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-default-400 hover:text-foreground hover:bg-content2 transition-colors"
                    >
                      + New Request
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ===== CENTER: Request Builder ===== */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {!activeRequest ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <p className="text-6xl mb-4">⚡</p>
                <p className="text-xl font-semibold text-foreground">Select a Request</p>
                <p className="text-default-500 mt-2">
                  Or create a collection and add a request to get started.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Request name + method + URL bar */}
              <div className="p-3 border-b border-divider bg-content1">
                <div className="flex items-center gap-2 mb-2">
                  <Input
                    size="sm"
                    placeholder="Request Name"
                    value={activeRequest.name}
                    onChange={(e) => updateActiveRequest({ name: e.target.value })}
                    classNames={{ inputWrapper: 'h-7 bg-transparent', input: 'font-semibold text-sm' }}
                    variant="underlined"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    size="sm"
                    selectedKeys={[activeRequest.method]}
                    onSelectionChange={(keys) => {
                      const method = Array.from(keys)[0] as HttpMethod
                      updateActiveRequest({ method })
                    }}
                    className="w-32 shrink-0"
                    classNames={{ trigger: 'h-9' }}
                    aria-label="HTTP Method"
                  >
                    {HTTP_METHODS.map((m) => (
                      <SelectItem key={m} textValue={m}>
                        <Chip size="sm" color={METHOD_COLORS[m]} variant="flat">{m}</Chip>
                      </SelectItem>
                    ))}
                  </Select>
                  <Input
                    size="sm"
                    placeholder="https://api.example.com/endpoint"
                    value={activeRequest.url}
                    onChange={(e) => updateActiveRequest({ url: e.target.value })}
                    classNames={{ inputWrapper: 'h-9', input: 'font-mono text-sm' }}
                    variant="bordered"
                  />
                  <Button
                    color="primary"
                    size="sm"
                    onPress={executeRequest}
                    isLoading={executing}
                    className="px-6 h-9 font-semibold shrink-0"
                  >
                    Send
                  </Button>
                </div>
              </div>

              {/* Request tabs: Params, Headers, Body, Auth, Chain */}
              <div className="flex-1 overflow-hidden flex flex-col">
                <Tabs
                  selectedKey={requestTab}
                  onSelectionChange={(k) => setRequestTab(k as string)}
                  size="sm"
                  variant="underlined"
                  color="primary"
                  className="px-3 pt-2 shrink-0"
                >
                  <Tab key="params" title={`Params ${activeRequest.queryParams.filter(q => q.enabled && q.key).length > 0 ? `(${activeRequest.queryParams.filter(q => q.enabled && q.key).length})` : ''}`} />
                  <Tab key="headers" title={`Headers ${activeRequest.headers.filter(h => h.enabled && h.key).length > 0 ? `(${activeRequest.headers.filter(h => h.enabled && h.key).length})` : ''}`} />
                  <Tab key="body" title="Body" />
                  <Tab key="auth" title="Auth" />
                  <Tab key="chain" title="Chain" />
                  <Tab key="description" title="Description" />
                </Tabs>

                <div className="flex-1 overflow-y-auto p-3">
                  {requestTab === 'params' && (
                    <KVEditor
                      pairs={activeRequest.queryParams}
                      onChange={(qp) => updateActiveRequest({ queryParams: qp })}
                      placeholder={{ key: 'Parameter', value: 'Value' }}
                    />
                  )}

                  {requestTab === 'headers' && (
                    <KVEditor
                      pairs={activeRequest.headers}
                      onChange={(h) => updateActiveRequest({ headers: h })}
                      placeholder={{ key: 'Header', value: 'Value' }}
                    />
                  )}

                  {requestTab === 'body' && (
                    <div className="flex flex-col gap-3">
                      <Select
                        size="sm"
                        label="Body Type"
                        selectedKeys={[activeRequest.body.type]}
                        onSelectionChange={(keys) => {
                          const type = Array.from(keys)[0] as ApiRequest['body']['type']
                          updateActiveRequest({ body: { ...activeRequest.body, type } })
                        }}
                        className="max-w-xs"
                        aria-label="Body type"
                      >
                        {(['none', 'json', 'form-data', 'x-www-form-urlencoded', 'raw'] as const).map((t) => (
                          <SelectItem key={t}>{t}</SelectItem>
                        ))}
                      </Select>

                      {activeRequest.body.type !== 'none' && (
                        <div className="rounded-lg overflow-hidden border border-divider" style={{ height: '200px' }}>
                          <MonacoEditor
                            height="200px"
                            language={activeRequest.body.type === 'json' ? 'json' : 'text'}
                            theme="vs-dark"
                            value={activeRequest.body.content}
                            onChange={(v) =>
                              updateActiveRequest({ body: { ...activeRequest.body, content: v ?? '' } })
                            }
                            options={{
                              minimap: { enabled: false },
                              fontSize: 13,
                              lineNumbers: 'on',
                              wordWrap: 'on',
                              formatOnPaste: true,
                              automaticLayout: true,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {requestTab === 'auth' && (
                    <div className="flex flex-col gap-4">
                      <Select
                        size="sm"
                        label="Auth Type"
                        selectedKeys={[activeRequest.authType]}
                        onSelectionChange={(keys) => {
                          const authType = Array.from(keys)[0] as ApiRequest['authType']
                          updateActiveRequest({ authType })
                        }}
                        className="max-w-xs"
                        aria-label="Auth type"
                      >
                        {(['none', 'bearer', 'basic', 'api-key'] as const).map((t) => (
                          <SelectItem key={t}>{t === 'bearer' ? 'Bearer Token' : t === 'api-key' ? 'API Key' : t === 'basic' ? 'Basic Auth' : 'No Auth'}</SelectItem>
                        ))}
                      </Select>

                      {activeRequest.authType === 'bearer' && (
                        <Input
                          label="Bearer Token"
                          placeholder="Enter token..."
                          value={activeRequest.authConfig.token ?? ''}
                          onChange={(e) =>
                            updateActiveRequest({ authConfig: { ...activeRequest.authConfig, token: e.target.value } })
                          }
                          variant="bordered"
                          size="sm"
                        />
                      )}

                      {activeRequest.authType === 'basic' && (
                        <div className="flex flex-col gap-2">
                          <Input
                            label="Username"
                            value={activeRequest.authConfig.username ?? ''}
                            onChange={(e) =>
                              updateActiveRequest({ authConfig: { ...activeRequest.authConfig, username: e.target.value } })
                            }
                            variant="bordered"
                            size="sm"
                          />
                          <Input
                            label="Password"
                            type="password"
                            value={activeRequest.authConfig.password ?? ''}
                            onChange={(e) =>
                              updateActiveRequest({ authConfig: { ...activeRequest.authConfig, password: e.target.value } })
                            }
                            variant="bordered"
                            size="sm"
                          />
                        </div>
                      )}

                      {activeRequest.authType === 'api-key' && (
                        <div className="flex flex-col gap-2">
                          <Input
                            label="Key Name"
                            placeholder="X-API-Key"
                            value={activeRequest.authConfig.key ?? ''}
                            onChange={(e) =>
                              updateActiveRequest({ authConfig: { ...activeRequest.authConfig, key: e.target.value } })
                            }
                            variant="bordered"
                            size="sm"
                          />
                          <Input
                            label="Key Value"
                            value={activeRequest.authConfig.value ?? ''}
                            onChange={(e) =>
                              updateActiveRequest({ authConfig: { ...activeRequest.authConfig, value: e.target.value } })
                            }
                            variant="bordered"
                            size="sm"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {requestTab === 'chain' && (
                    <Card>
                      <CardHeader>
                        <div>
                          <h3 className="text-sm font-semibold">Request Chaining</h3>
                          <p className="text-default-400 text-xs mt-0.5">
                            Use the response from another request as input to this one.
                          </p>
                        </div>
                      </CardHeader>
                      <CardBody className="gap-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={activeRequest.chainConfig?.enabled ?? false}
                            onChange={(e) =>
                              updateActiveRequest({
                                chainConfig: {
                                  enabled: e.target.checked,
                                  sourceRequestId: activeRequest.chainConfig?.sourceRequestId ?? '',
                                  jsonPath: activeRequest.chainConfig?.jsonPath ?? '$.token',
                                  targetField: activeRequest.chainConfig?.targetField ?? 'header',
                                  targetKey: activeRequest.chainConfig?.targetKey ?? 'Authorization',
                                },
                              })
                            }
                          />
                          <span className="text-sm">Enable chaining</span>
                        </div>

                        {activeRequest.chainConfig?.enabled && (
                          <>
                            <Input
                              size="sm"
                              label="JSON Path"
                              placeholder="$.data.token"
                              value={activeRequest.chainConfig.jsonPath}
                              onChange={(e) =>
                                updateActiveRequest({
                                  chainConfig: { ...activeRequest.chainConfig!, jsonPath: e.target.value },
                                })
                              }
                              variant="bordered"
                              description="Extract from source response"
                            />
                            <Input
                              size="sm"
                              label="Target Key"
                              placeholder="Authorization"
                              value={activeRequest.chainConfig.targetKey}
                              onChange={(e) =>
                                updateActiveRequest({
                                  chainConfig: { ...activeRequest.chainConfig!, targetKey: e.target.value },
                                })
                              }
                              variant="bordered"
                              description="Header/field name to inject into"
                            />
                          </>
                        )}
                      </CardBody>
                    </Card>
                  )}

                  {requestTab === 'description' && (
                    <textarea
                      className="w-full h-32 bg-content2 rounded-lg p-3 text-sm text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary"
                      placeholder="Describe this request..."
                      value={activeRequest.description}
                      onChange={(e) => updateActiveRequest({ description: e.target.value })}
                    />
                  )}
                </div>

                {/* Code snippets bar */}
                <div className="border-t border-divider px-3 py-2 flex gap-2 shrink-0">
                  <span className="text-xs text-default-400 self-center">Export as:</span>
                  {(['curl', 'fetch', 'axios'] as const).map((fmt) => (
                    <Button key={fmt} size="sm" variant="flat" onPress={() => generateSnippet(fmt)}>
                      {fmt}
                    </Button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* ===== RIGHT PANEL: Response ===== */}
        <div className="w-[420px] shrink-0 border-l border-divider flex flex-col overflow-hidden bg-content1">
          <div className="flex items-center justify-between px-3 py-2 border-b border-divider">
            <span className="text-sm font-semibold text-foreground">Response</span>
            {response && (
              <div className="flex items-center gap-2">
                <StatusBadge status={response.status} />
                <Chip size="sm" variant="flat">
                  {response.durationMs}ms
                </Chip>
                <Chip size="sm" variant="flat">
                  {response.size < 1024 ? `${response.size}B` : `${(response.size / 1024).toFixed(1)}KB`}
                </Chip>
              </div>
            )}
          </div>

          {executing && (
            <div className="flex-1 flex items-center justify-center">
              <Spinner size="lg" label="Executing request..." color="primary" />
            </div>
          )}

          {!executing && !response && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center px-4">
                <p className="text-4xl mb-3">📡</p>
                <p className="text-default-400 text-sm">Hit Send to get a response</p>
              </div>
            </div>
          )}

          {!executing && response && (
            <>
              {response.error && (
                <div className="p-3">
                  <Card className="border-danger">
                    <CardBody>
                      <p className="text-danger text-sm">❌ {response.error}</p>
                    </CardBody>
                  </Card>
                </div>
              )}

              <Tabs
                selectedKey={responseTab}
                onSelectionChange={(k) => setResponseTab(k as string)}
                size="sm"
                variant="underlined"
                color="primary"
                className="px-3 pt-2 shrink-0"
              >
                <Tab key="body" title="Body" />
                <Tab key="headers" title={`Headers (${Object.keys(response.headers).length})`} />
                {response.generatedTypes && <Tab key="types" title="TS Types" />}
              </Tabs>

              <div className="flex-1 overflow-hidden">
                {responseTab === 'body' && (
                  <MonacoEditor
                    height="100%"
                    language={responseLanguage}
                    theme="vs-dark"
                    value={prettyBody}
                    options={{
                      readOnly: true,
                      minimap: { enabled: false },
                      fontSize: 12,
                      lineNumbers: 'off',
                      wordWrap: 'on',
                      automaticLayout: true,
                      scrollBeyondLastLine: false,
                    }}
                  />
                )}

                {responseTab === 'headers' && (
                  <div className="p-3 space-y-1 overflow-y-auto h-full">
                    {Object.entries(response.headers).map(([k, v]) => (
                      <div key={k} className="flex gap-2 text-xs font-mono">
                        <span className="text-primary shrink-0">{k}:</span>
                        <span className="text-default-400 break-all">{v}</span>
                      </div>
                    ))}
                  </div>
                )}

                {responseTab === 'types' && response.generatedTypes && (
                  <MonacoEditor
                    height="100%"
                    language="typescript"
                    theme="vs-dark"
                    value={response.generatedTypes}
                    options={{
                      readOnly: true,
                      minimap: { enabled: false },
                      fontSize: 12,
                      automaticLayout: true,
                    }}
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ===== New Collection Modal ===== */}
      <Modal isOpen={isNewColOpen} onOpenChange={onNewColChange} placement="center">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>📁 New Collection</ModalHeader>
              <ModalBody>
                <Input
                  label="Collection Name"
                  placeholder="My API Collection"
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  variant="bordered"
                  onKeyDown={(e) => e.key === 'Enter' && createCollection()}
                />
              </ModalBody>
              <ModalFooter>
                <Button variant="light" onPress={onClose}>Cancel</Button>
                <Button color="primary" onPress={createCollection}>Create</Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      {/* ===== Code Snippet Modal ===== */}
      <Modal isOpen={isSnippetOpen} onOpenChange={onSnippetChange} size="2xl" placement="center">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>
                <div className="flex gap-2 items-center">
                  <span>Code Snippet</span>
                  <Chip size="sm" variant="flat">{snippetFormat}</Chip>
                </div>
              </ModalHeader>
              <ModalBody>
                <div className="rounded-lg overflow-hidden border border-divider">
                  <MonacoEditor
                    height="300px"
                    language={snippetFormat === 'curl' ? 'shell' : snippetFormat === 'fetch' ? 'javascript' : 'javascript'}
                    theme="vs-dark"
                    value={snippet ?? ''}
                    options={{
                      readOnly: true,
                      minimap: { enabled: false },
                      fontSize: 13,
                      automaticLayout: true,
                    }}
                  />
                </div>
              </ModalBody>
              <ModalFooter>
                <Button
                  variant="flat"
                  onPress={() => {
                    if (snippet) navigator.clipboard.writeText(snippet)
                  }}
                >
                  📋 Copy
                </Button>
                <Button color="primary" onPress={onClose}>Done</Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      {/* ===== Environments Modal ===== */}
      <Modal isOpen={isEnvOpen} onOpenChange={onEnvChange} size="lg" placement="center">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>🌍 Environments</ModalHeader>
              <ModalBody>
                {environments.length === 0 ? (
                  <p className="text-default-400 text-sm text-center py-4">
                    No environments yet. Create one to use variables like {"{{baseUrl}}"}.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {environments.map((env) => (
                      <div key={env.id} className="flex items-center justify-between p-2 bg-content2 rounded-lg">
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            checked={env.isActive}
                            onChange={async () => {
                              await fetch(`/api/environments/${env.id}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ name: env.name, variables: env.variables, activate: true }),
                              })
                              await loadEnvironments()
                            }}
                          />
                          <span className="font-medium text-sm">{env.name}</span>
                          <Chip size="sm" variant="flat">{env.variables.length} vars</Chip>
                        </div>
                        {env.isActive && <Chip size="sm" color="success" variant="flat">Active</Chip>}
                      </div>
                    ))}
                  </div>
                )}
              </ModalBody>
              <ModalFooter>
                <Button variant="light" onPress={onClose}>Close</Button>
                <Button
                  color="primary"
                  onPress={async () => {
                    const name = prompt('Environment name:')
                    if (!name) return
                    await fetch('/api/environments', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ name, variables: [] }),
                    })
                    await loadEnvironments()
                  }}
                >
                  + New Environment
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  )
}
