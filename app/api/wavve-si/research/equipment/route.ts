export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "res_equipment" WHERE "organizationId" = $1 ORDER BY name`, [session.organizationId])
    return NextResponse.json({ equipment: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { name, serialNumber, manufacturer, model, location, calibrationDue, notes } = b || {}
    if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "res_equipment"
       (id, "organizationId", name, "serialNumber", manufacturer, model, location, "calibrationDue", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE',$9,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, name, serialNumber || null, manufacturer || null,
       model || null, location || null, calibrationDue || null, notes || null])
    return NextResponse.json({ equipment: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}