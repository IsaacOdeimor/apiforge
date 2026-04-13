import { NextRequest, NextResponse } from 'next/server'
import { getRequest, updateRequest, deleteRequest } from '../../../../lib/collections'

export const dynamic = 'force-dynamic'

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const req = getRequest(params.id)
  if (!req) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(req)
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json()
    updateRequest(params.id, body)
    return NextResponse.json({ message: 'Updated' })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  deleteRequest(params.id)
  return NextResponse.json({ message: 'Deleted' })
}
