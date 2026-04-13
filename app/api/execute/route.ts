import { NextRequest, NextResponse } from 'next/server'
import { executeRequest } from '../../../lib/executor'
import { getActiveEnvironment } from '../../../lib/environments'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json()
    const env = getActiveEnvironment()
    const result = await executeRequest(payload, env)
    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json(
      { error: String(err), status: 0, statusText: 'Error', headers: {}, body: '', durationMs: 0, size: 0, contentType: '' },
      { status: 500 }
    )
  }
}
