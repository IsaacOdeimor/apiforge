import { NextRequest, NextResponse } from 'next/server'
import {
  getCollection,
  updateCollection,
  deleteCollection,
  getCollectionRequests,
} from '../../../../lib/collections'

export const dynamic = 'force-dynamic'

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    const collection = getCollection(params.id)
    if (!collection) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const requests = getCollectionRequests(params.id)
    return NextResponse.json({ ...collection, requests })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { name, description } = await req.json()
    updateCollection(params.id, name, description ?? '')
    return NextResponse.json({ message: 'Updated' })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  try {
    deleteCollection(params.id)
    return NextResponse.json({ message: 'Deleted' })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
