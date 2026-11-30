export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const VALID = ['PENDING','CONFIRMED','SHIPPED','DELIVERED','CANCELLED']

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const o = await pool.query(
      `SELECT * FROM "ecom_order" WHERE id = $1 AND "organizationId" = $2`,
      [params.id, session.organizationId])
    if (!o.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const items = await pool.query(`SELECT * FROM "ecom_order_item" WHERE "orderId" = $1 ORDER BY "createdAt" ASC`, [params.id])
    return NextResponse.json({ order: o.rows[0], items: items.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { status, paymentStatus, notes } = body || {}
    if (status && !VALID.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    const sets: string[] = []
    const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (paymentStatus) { vals.push(paymentStatus); sets.push(`"paymentStatus" = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (!sets.length) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id, session.organizationId)
    const res = await pool.query(
      `UPDATE "ecom_order" SET ${sets.join(', ')}
       WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!res.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ order: res.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}