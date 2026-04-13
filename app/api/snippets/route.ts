import { NextRequest, NextResponse } from 'next/server'
import { generateCurlSnippet, generateFetchSnippet, generateAxiosSnippet } from '../../../lib/executor'
import type { ExecuteRequestPayload } from '../../../types'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const { payload, format } = await req.json() as { payload: ExecuteRequestPayload; format: string }

    let snippet: string
    switch (format) {
      case 'curl':
        snippet = generateCurlSnippet(payload)
        break
      case 'fetch':
        snippet = generateFetchSnippet(payload)
        break
      case 'axios':
        snippet = generateAxiosSnippet(payload)
        break
      default:
        return NextResponse.json({ error: 'Unknown format' }, { status: 400 })
    }

    return NextResponse.json({ snippet })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
