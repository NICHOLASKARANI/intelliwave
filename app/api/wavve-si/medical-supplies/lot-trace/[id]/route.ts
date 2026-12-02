export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "LotTrace" WHERE id = $1 AND "organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ trace: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { patientId, patientName, dispensedAt, dispensedBy, quantity, status, notes } = body || {}
    const sets: string[] = []; const vals: any[] = []
    if (patientId !== undefined) { vals.push(patientId); sets.push(`"patientId" = $${vals.length}`) }
    if (patientName !== undefined) { vals.push(patientName); sets.push(`"patientName" = $${vals.length}`) }
    if (dispensedAt !== undefined) { vals.push(dispensedAt); sets.push(`"dispensedAt" = $${vals.length}::timestamp`) }
    if (dispensedBy !== undefined) { vals.push(dispensedBy); sets.push(`"dispensedBy" = $${vals.length}`) }
    if (quantity !== undefined) { vals.push(quantity); sets.push(`quantity = $${vals.length}`) }
    if (status !== undefined) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)
    const res = await pool.query(
      `UPDATE "LotTrace" SET ${sets.join(', ')}
       WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ trace: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}