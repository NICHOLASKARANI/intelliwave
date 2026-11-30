export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status') || ''
    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    const res = await pool.query(
      `SELECT id, "orderNumber", "buyerName", "buyerPhone", total, status, "paymentStatus", "createdAt"
       FROM "ecom_order" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ orders: res.rows })
  } catch (e: any) {
    console.error('[orders GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { buyerName, buyerPhone, buyerEmail, shippingAddress, notes, paymentMethod } = body || {}
    if (!buyerName) return NextResponse.json({ error: 'buyerName required' }, { status: 400 })
    const token = req.cookies.get('ecom_session')?.value || req.headers.get('x-ecom-session') || 'anon'
    const cartRes = await pool.query(
      `SELECT id FROM "ecom_cart" WHERE "organizationId" = $1 AND "sessionToken" = $2 AND status = 'OPEN' LIMIT 1`,
      [session.organizationId, token])
    if (!cartRes.rows.length) return NextResponse.json({ error: 'Cart is empty' }, { status: 400 })
    const cartId = cartRes.rows[0].id
    const itemsRes = await pool.query(`SELECT * FROM "ecom_cart_item" WHERE "cartId" = $1`, [cartId])
    if (!itemsRes.rows.length) return NextResponse.json({ error: 'Cart is empty' }, { status: 400 })

    const settingsRes = await pool.query(
      `SELECT "taxPercent", "deliveryFee" FROM "ecom_store" WHERE "organizationId" = $1 LIMIT 1`,
      [session.organizationId])
    const taxPercent = Number(settingsRes.rows[0]?.taxPercent) || 0
    const deliveryFee = Number(settingsRes.rows[0]?.deliveryFee) || 0

    const subtotal = itemsRes.rows.reduce((s: number, i: any) => s + Number(i.lineTotal || 0), 0)
    const taxAmount = subtotal * (taxPercent / 100)
    const total = subtotal + taxAmount + deliveryFee

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const cnt = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "ecom_order" WHERE "organizationId" = $1 AND "orderNumber" LIKE $2`,
      [session.organizationId, `EC-${dateStr}-%`])
    const orderNumber = `EC-${dateStr}-${String(cnt.rows[0].c + 1).padStart(4, '0')}`
    const orderId = require('crypto').randomUUID()

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(
        `INSERT INTO "ecom_order"
         (id, "organizationId", "orderNumber", "cartId", "buyerName", "buyerPhone", "buyerEmail",
          "shippingAddress", subtotal, "taxAmount", "deliveryFee", total, currency, status,
          "paymentMethod", "paymentStatus", notes, "createdAt", "updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'KES','PENDING',$13,'UNPAID',$14,NOW(),NOW())`,
        [orderId, session.organizationId, orderNumber, cartId, buyerName,
         buyerPhone || null, buyerEmail || null, shippingAddress || null,
         subtotal, taxAmount, deliveryFee, total, paymentMethod || null, notes || null])

      for (const it of itemsRes.rows) {
        await client.query(
          `INSERT INTO "ecom_order_item"
           (id, "orderId", "productId", "productName", quantity, "unitPrice", "lineTotal", "createdAt")
           VALUES ($1,$2,$3,$4,$5,$6,$7,NOW())`,
          [require('crypto').randomUUID(), orderId, it.productId, it.productName,
           it.quantity, it.unitPrice, it.lineTotal])
      }
      await client.query(`UPDATE "ecom_cart" SET status = 'CHECKED_OUT', "updatedAt" = NOW() WHERE id = $1`, [cartId])
      await client.query('COMMIT')
      return NextResponse.json({
        order: { id: orderId, orderNumber, total, status: 'PENDING' }
      }, { status: 201 })
    } catch (err) {
      await client.query('ROLLBACK'); throw err
    } finally { client.release() }
  } catch (e: any) {
    console.error('[orders POST]', e?.message)
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }
}