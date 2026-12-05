export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const q = sp.get('q')
    const warehouseId = sp.get('warehouseId')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))

    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (warehouseId) { params.push(warehouseId); where.push(`"warehouseId" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`"binCode" ILIKE $${params.length}`) }

    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM "WhseBin" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rowsRes = await pool.query(
      `SELECT * FROM "WhseBin" WHERE ${where.join(' AND ')}
       ORDER BY "binCode" LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ bins: rowsRes.rows, total: countRes.rows[0].total })
  } catch (error: any) {
    console.error('[bin GET]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { warehouseId, binCode, zone, aisle, rack, level, capacity, notes } = body || {}
    if (!binCode) return NextResponse.json({ error: 'binCode required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "WhseBin"
       (id, "organizationId", "warehouseId", "binCode", zone, aisle, rack, level, capacity, "currentOccupancy", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,0,'ACTIVE',$10,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, warehouseId || null, binCode, zone || null, aisle || null, rack || null, level || null, capacity || 0, notes || null])
    return NextResponse.json({ bin: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[bin POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}