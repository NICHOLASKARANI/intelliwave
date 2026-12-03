export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const q = req.nextUrl.searchParams.get('q') || ''
    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR phone ILIKE $${params.length})`) }
    const res = await pool.query(
      `SELECT c.*, (
        SELECT COUNT(*)::int FROM "wst_bin" b WHERE b."customerId" = c.id AND b.status = 'ACTIVE'
      ) AS "activeBins", (
        SELECT COUNT(*)::int FROM "wst_collection" col WHERE col."customerId" = c.id AND col.status = 'SCHEDULED'
      ) AS "pendingCollections"
       FROM "wst_customer" c WHERE ${where.join(' AND ')} ORDER BY c.name LIMIT 300`, params)
    return NextResponse.json({ customers: res.rows, total: res.rows.length })
  } catch (e: any) {
    console.error('[wst customers GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { name, phone, email, address, customerType, zone, gpsLatitude, gpsLongitude, notes } = b || {}
    if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "wst_customer"
       (id, "organizationId", name, phone, email, address, "customerType", zone,
        "gpsLatitude", "gpsLongitude", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'ACTIVE',$11,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, name, phone || null, email || null, address || null,
       customerType || 'RESIDENTIAL', zone || null,
       gpsLatitude != null ? Number(gpsLatitude) : null,
       gpsLongitude != null ? Number(gpsLongitude) : null, notes || null])
    return NextResponse.json({ customer: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[wst customers POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}