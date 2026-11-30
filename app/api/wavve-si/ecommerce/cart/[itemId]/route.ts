export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function PATCH(req: NextRequest, { params }: { params: { itemId: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { quantity } = body || {}
    if (!quantity || quantity < 1) return NextResponse.json({ error: 'quantity required' }, { status: 400 })
    const itemRes = await pool.query(
      `SELECT ci.id, ci."unitPrice", c."organizationId"
       FROM "ecom_cart_item" ci JOIN "ecom_cart" c ON c.id = ci."cartId"
       WHERE ci.id = $1 AND c."organizationId" = $2`,
      [params.itemId, session.organizationId])
    if (!itemRes.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const unitPrice = Number(itemRes.rows[0].unitPrice) || 0
    await pool.query(
      `UPDATE "ecom_cart_item" SET quantity = $1, "lineTotal" = $2 WHERE id = $3`,
      [quantity, quantity * unitPrice, params.itemId])
    return NextResponse.json({ ok: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { itemId: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await pool.query(
      `DELETE FROM "ecom_cart_item" WHERE id = $1 AND "cartId" IN (
        SELECT id FROM "ecom_cart" WHERE "organizationId" = $2)`,
      [params.itemId, session.organizationId])
    return NextResponse.json({ ok: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}