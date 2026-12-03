export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT b.*, c.name AS "customerName" FROM "wst_bin" b
       JOIN "wst_customer" c ON c.id = b."customerId"
       WHERE b."organizationId" = $1 ORDER BY b.code`, [session.organizationId])
    return NextResponse.json({ bins: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { customerId, code, size, wasteType, notes } = b || {}
    if (!customerId || !code) return NextResponse.json({ error: 'customerId and code required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "wst_bin"
       (id, "organizationId", "customerId", code, size, "wasteType", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,'ACTIVE',$7,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, customerId, code, size || 'STANDARD', wasteType || 'GENERAL', notes || null])
    return NextResponse.json({ bin: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}