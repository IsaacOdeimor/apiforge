import { NextRequest, NextResponse } from 'next/server'
import { updateEnvironment, deleteEnvironment, setActiveEnvironment } from '../../../../lib/environments'

export const dynamic = 'force-dynamic'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { name, variables, activate } = await req.json()
    updateEnvironment(params.id, name, variables ?? [])
    if (activate) setActiveEnvironment(params.id)
    return NextResponse.json({ message: 'Updated' })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  deleteEnvironment(params.id)
  return NextResponse.json({ message: 'Deleted' })
}
