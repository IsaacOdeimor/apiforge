import { NextRequest, NextResponse } from 'next/server'
import { getAllEnvironments, createEnvironment, setActiveEnvironment } from '../../../lib/environments'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json(getAllEnvironments())
}

export async function POST(req: NextRequest) {
  try {
    const { name, variables, activate } = await req.json()
    const env = createEnvironment(name, variables ?? [])
    if (activate) setActiveEnvironment(env.id)
    return NextResponse.json(env, { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
