export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const q = sp.get('q') || ''
    const category = sp.get('category') || ''
    const limit = Math.min(500, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))
    const where: string[] = ['"organizationId" = $1', '"isActive" = TRUE']
    const params: any[] = [session.organizationId]
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR sku ILIKE $${params.length})`) }
    if (category) { params.push(category); where.push(`category = $${params.length}`) }
    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM "Product" WHERE ${where.join(' AND ')}`, params)
    params.push(limit, offset)
    const rowsRes = await pool.query(
      `SELECT id, name, sku, barcode, description, category, unit, "sellingPrice",
              "costPrice", "isActive", "createdAt"
       FROM "Product" WHERE ${where.join(' AND ')}
       ORDER BY "createdAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ products: rowsRes.rows, total: countRes.rows[0].total })
  } catch (e: any) {
    console.error('[ecom products GET]', e?.message)
    return NextResponse.json({ error: 'Failed to load products' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { name, sku, description, category, unit, sellingPrice, costPrice, isActive } = body || {}
    if (!name || !sellingPrice) return NextResponse.json({ error: 'name and sellingPrice required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "Product"
       (id, "organizationId", name, sku, description, category, unit, "sellingPrice",
        "costPrice", "isActive", "isTracked", "trackSerial", "trackBatch", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,FALSE,FALSE,FALSE,NOW(),NOW())
       RETURNING id, name, sku, category, "sellingPrice", "createdAt"`,
      [id, session.organizationId, name, sku || `SKU-${id.slice(0,8)}`,
       description || null, category || 'General', unit || 'pc',
       Number(sellingPrice), Number(costPrice) || 0, isActive !== false])
    return NextResponse.json({ product: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[ecom products POST]', e?.message)
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 })
  }
}