export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT l.*, p.title AS "propertyTitle", p.address AS "propertyAddress"
       FROM "PropLease" l LEFT JOIN "PropProperty" p ON p.id = l."propertyId"
       WHERE l.id = $1 AND l."organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const paymentsRes = await pool.query(
      `SELECT * FROM "PropRentPayment" WHERE "leaseId" = $1 ORDER BY "dueDate" DESC`, [params.id])
    return NextResponse.json({ lease: res.rows[0], payments: paymentsRes.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { status, monthlyRent, endDate, notes, tenantPhone, tenantEmail } = body || {}
    const sets: string[] = []; const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (monthlyRent !== undefined) { vals.push(monthlyRent); sets.push(`"monthlyRent" = $${vals.length}`) }
    if (endDate !== undefined) { vals.push(endDate); sets.push(`"endDate" = $${vals.length}::timestamp`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (tenantPhone !== undefined) { vals.push(tenantPhone); sets.push(`"tenantPhone" = $${vals.length}`) }
    if (tenantEmail !== undefined) { vals.push(tenantEmail); sets.push(`"tenantEmail" = $${vals.length}`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)
    const res = await pool.query(
      `UPDATE "PropLease" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ lease: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}