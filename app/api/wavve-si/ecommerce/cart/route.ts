export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

function getSession(req: NextRequest): string {
  const cookie = req.cookies.get('ecom_session')?.value
  if (cookie) return cookie
  return req.headers.get('x-ecom-session') || 'anon'
}

async function ensureCart(orgId: string, sessionToken: string): Promise<string> {
  const existing = await pool.query(
    `SELECT id FROM "ecom_cart" WHERE "organizationId" = $1 AND "sessionToken" = $2 AND status = 'OPEN' LIMIT 1`,
    [orgId, sessionToken])
  if (existing.rows.length) return existing.rows[0].id
  const id = require('crypto').randomUUID()
  await pool.query(
    `INSERT INTO "ecom_cart" (id, "organizationId", "sessionToken", status, "createdAt", "updatedAt")
     VALUES ($1,$2,$3,'OPEN',NOW(),NOW())`, [id, orgId, sessionToken])
  return id
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const token = getSession(req)
    const cartId = await ensureCart(session.organizationId, token)
    const cart = await pool.query(`SELECT * FROM "ecom_cart" WHERE id = $1`, [cartId])
    const items = await pool.query(`SELECT * FROM "ecom_cart_item" WHERE "cartId" = $1 ORDER BY "createdAt" ASC`, [cartId])
    const subtotal = items.rows.reduce((s: number, i: any) => s + Number(i.lineTotal || 0), 0)
    return NextResponse.json({ cart: cart.rows[0], items: items.rows, subtotal, itemCount: items.rows.length })
  } catch (e: any) {
    console.error('[cart GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const token = getSession(req)
    const body = await req.json()
    const { productId, quantity } = body || {}
    if (!productId || !quantity || quantity < 1) return NextResponse.json({ error: 'productId and quantity required' }, { status: 400 })
    const productRes = await pool.query(
      `SELECT id, name, "sellingPrice" FROM "Product" WHERE id = $1 AND "organizationId" = $2`,
      [productId, session.organizationId])
    if (!productRes.rows.length) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    const product = productRes.rows[0]
    const cartId = await ensureCart(session.organizationId, token)
    const existing = await pool.query(
      `SELECT id, quantity FROM "ecom_cart_item" WHERE "cartId" = $1 AND "productId" = $2 LIMIT 1`,
      [cartId, productId])
    const unitPrice = Number(product.sellingPrice) || 0
    if (existing.rows.length) {
      const newQty = existing.rows[0].quantity + quantity
      await pool.query(
        `UPDATE "ecom_cart_item" SET quantity = $1, "lineTotal" = $2 WHERE id = $3`,
        [newQty, newQty * unitPrice, existing.rows[0].id])
    } else {
      await pool.query(
        `INSERT INTO "ecom_cart_item" (id, "cartId", "productId", "productName", quantity, "unitPrice", "lineTotal", "createdAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,NOW())`,
        [require('crypto').randomUUID(), cartId, productId, product.name, quantity, unitPrice, quantity * unitPrice])
    }
    return NextResponse.json({ ok: true, cartId }, { status: 201 })
  } catch (e: any) {
    console.error('[cart POST]', e?.message)
    return NextResponse.json({ error: 'Failed to add item' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const token = getSession(req)
    const c = await pool.query(
      `SELECT id FROM "ecom_cart" WHERE "organizationId" = $1 AND "sessionToken" = $2 AND status = 'OPEN' LIMIT 1`,
      [session.organizationId, token])
    if (c.rows.length) {
      await pool.query(`DELETE FROM "ecom_cart_item" WHERE "cartId" = $1`, [c.rows[0].id])
    }
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}