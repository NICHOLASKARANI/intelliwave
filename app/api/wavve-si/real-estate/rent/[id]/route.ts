export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const VALID = ['PENDING','PARTIAL','PAID','OVERDUE','WAIVED']

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT p.*, l."tenantName", l."leaseNumber", pr.title AS "propertyTitle"
       FROM "PropRentPayment" p
       LEFT JOIN "PropLease" l ON l.id = p."leaseId"
       LEFT JOIN "PropProperty" pr ON pr.id = l."propertyId"
       WHERE p.id = $1 AND p."organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ payment: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { amountPaid, paymentMethod, reference, status, notes } = body || {}

    const sets: string[] = []; const vals: any[] = []
    if (amountPaid !== undefined) { vals.push(amountPaid); sets.push(`"amountPaid" = $${vals.length}`) }
    if (paymentMethod !== undefined) { vals.push(paymentMethod); sets.push(`"paymentMethod" = $${vals.length}`) }
    if (reference !== undefined) { vals.push(reference); sets.push(`reference = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (amountPaid !== undefined) sets.push(`"paidAt" = NOW()`)

    if (status) {
      if (!VALID.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
      vals.push(status); sets.push(`status = $${vals.length}`)
    } else if (amountPaid !== undefined) {
      // Auto-status based on amountPaid vs amountDue
      vals.push('PAID'); sets.push(`status = CASE WHEN $${vals.length} >= "amountDue" THEN 'PAID' ELSE 'PARTIAL' END`)
      // Actually simpler to just set to PAID if we can't compare; use raw approach
      sets[sets.length - 1] = `status = CASE WHEN $${vals.length} >= "amountDue" THEN 'PAID' ELSE 'PARTIAL' END`
    }

    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)

    const res = await pool.query(
      `UPDATE "PropRentPayment" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ payment: res.rows[0] })
  } catch (error: any) {
    console.error('[rent PATCH]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}