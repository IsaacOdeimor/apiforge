import { NextRequest, NextResponse } from 'next/server'
import { getAllCollections, createCollection } from '../../../lib/collections'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const collections = getAllCollections()
    return NextResponse.json(collections)
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { name, description } = await req.json()
    if (!name?.trim()) return NextResponse.json({ error: 'name is required' }, { status: 400 })
    const collection = createCollection(name.trim(), description ?? '')
    return NextResponse.json(collection, { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
