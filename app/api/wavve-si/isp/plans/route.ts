export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "isp_plan" WHERE "organizationId" = $1 ORDER BY "speedMbps" ASC LIMIT 200`,
      [session.organizationId])
    return NextResponse.json({ plans: res.rows })
  } catch (e: any) {
    console.error('[isp plans GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { name, code, description, speedMbps, dataCapGb, price, billingCycle, isActive } = b || {}
    if (!name || !speedMbps || price == null) return NextResponse.json({ error: 'name, speedMbps, price required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "isp_plan"
       (id, "organizationId", name, code, description, "speedMbps", "dataCapGb", price,
        "billingCycle", "isActive", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, name, code || null, description || null,
       Number(speedMbps), dataCapGb != null ? Number(dataCapGb) : null,
       Number(price), billingCycle || 'MONTHLY', isActive !== false])
    return NextResponse.json({ plan: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[isp plans POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}