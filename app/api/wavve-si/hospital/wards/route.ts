export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT w.*,
              (SELECT COUNT(*) FROM "Bed" b WHERE b."wardId" = w.id)::int AS "bedCount",
              (SELECT COUNT(*) FROM "Bed" b WHERE b."wardId" = w.id AND b.status = 'OCCUPIED')::int AS "occupiedBeds"
       FROM "Ward" w WHERE w."organizationId" = $1
       ORDER BY w."wardName" ASC`, [session.organizationId])
    return NextResponse.json({ wards: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { wardName, wardType, floor, capacity, chargeNurseName, notes } = body || {}
    if (!wardName) return NextResponse.json({ error: 'wardName required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "Ward"
       (id, "organizationId", "wardName", "wardType", floor, capacity, "chargeNurseName", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE',$8,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, wardName, wardType || 'GENERAL', floor || null, capacity || 0,
       chargeNurseName || null, notes || null])
    return NextResponse.json({ ward: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[ward POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}