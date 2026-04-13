import { NextRequest, NextResponse } from 'next/server'
import { createRequest } from '../../../lib/collections'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { collectionId, ...rest } = body
    if (!collectionId) return NextResponse.json({ error: 'collectionId required' }, { status: 400 })
    const request = createRequest(collectionId, rest)
    return NextResponse.json(request, { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
