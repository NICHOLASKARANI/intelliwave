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
    const stage = sp.get('stage') || ''
    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR "internalCode" ILIKE $${params.length})`) }
    if (stage) { params.push(stage); where.push(`"lifecycleStage" = $${params.length}`) }
    const res = await pool.query(
      `SELECT i.*, p.name AS "productName" FROM "plm_item" i
       LEFT JOIN "Product" p ON p.id = i."productId"
       WHERE ${where.join(' AND ')}
       ORDER BY i."createdAt" DESC LIMIT 300`, params)
    return NextResponse.json({ items: res.rows, total: res.rows.length })
  } catch (e: any) {
    console.error('[plm items GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { name, internalCode, description, category, lifecycleStage, productId, owner, notes } = b || {}
    if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "plm_item"
       (id, "organizationId", "productId", name, "internalCode", description, category,
        "lifecycleStage", status, owner, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE',$9,$10,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, productId || null, name, internalCode || null,
       description || null, category || null, lifecycleStage || 'DESIGN', owner || null, notes || null])
    return NextResponse.json({ item: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[plm items POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}