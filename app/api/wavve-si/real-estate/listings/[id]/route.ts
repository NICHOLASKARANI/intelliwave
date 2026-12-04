export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const VALID = ['ACTIVE','PENDING','SOLD','RENTED','WITHDRAWN']

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT l.*, p.title AS "propertyTitle", p.address AS "propertyAddress"
       FROM "PropListing" l LEFT JOIN "PropProperty" p ON p.id = l."propertyId"
       WHERE l.id = $1 AND l."organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ listing: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { status, listedPrice, description, agentName, agentPhone, notes } = body || {}
    if (status && !VALID.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })

    const sets: string[] = []; const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (listedPrice !== undefined) { vals.push(listedPrice); sets.push(`"listedPrice" = $${vals.length}`) }
    if (description !== undefined) { vals.push(description); sets.push(`description = $${vals.length}`) }
    if (agentName !== undefined) { vals.push(agentName); sets.push(`"agentName" = $${vals.length}`) }
    if (agentPhone !== undefined) { vals.push(agentPhone); sets.push(`"agentPhone" = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)
    const res = await pool.query(
      `UPDATE "PropListing" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ listing: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}