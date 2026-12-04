export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const VALID = ['OPEN','ASSIGNED','IN_PROGRESS','COMPLETED','CANCELLED']

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT m.*, p.title AS "propertyTitle", p.address AS "propertyAddress"
       FROM "PropMaintenanceRequest" m LEFT JOIN "PropProperty" p ON p.id = m."propertyId"
       WHERE m.id = $1 AND m."organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ request: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { status, priority, assignedTo, estimatedCost, actualCost, resolutionNotes, notes } = body || {}
    if (status && !VALID.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })

    const sets: string[] = []; const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (priority) { vals.push(priority); sets.push(`priority = $${vals.length}`) }
    if (assignedTo !== undefined) { vals.push(assignedTo); sets.push(`"assignedTo" = $${vals.length}`) }
    if (estimatedCost !== undefined) { vals.push(estimatedCost); sets.push(`"estimatedCost" = $${vals.length}`) }
    if (actualCost !== undefined) { vals.push(actualCost); sets.push(`"actualCost" = $${vals.length}`) }
    if (resolutionNotes !== undefined) { vals.push(resolutionNotes); sets.push(`"resolutionNotes" = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (status === 'COMPLETED') sets.push(`"completedAt" = NOW()`)
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)
    const res = await pool.query(
      `UPDATE "PropMaintenanceRequest" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ request: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}