export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const VALID = ['OPEN','INVESTIGATING','RECALLED','RESOLVED','CLOSED']

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "ProductRecall" WHERE id = $1 AND "organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ recall: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { status, severity, resolutionNotes, notes } = body || {}
    if (status && !VALID.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })

    const sets: string[] = []; const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (severity) { vals.push(severity); sets.push(`severity = $${vals.length}`) }
    if (resolutionNotes !== undefined) { vals.push(resolutionNotes); sets.push(`"resolutionNotes" = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (status === 'RESOLVED' || status === 'CLOSED') sets.push(`"resolvedAt" = COALESCE("resolvedAt", NOW())`)
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)
    const res = await pool.query(
      `UPDATE "ProductRecall" SET ${sets.join(', ')}
       WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ recall: res.rows[0] })
  } catch (error: any) {
    console.error('[recall PATCH]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}