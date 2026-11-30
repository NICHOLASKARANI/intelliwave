export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT ss.*, sub."fullName" AS "subscriberName", p.name AS "planName", p."speedMbps"
       FROM "isp_subscription" ss
       JOIN "isp_subscriber" sub ON sub.id = ss."subscriberId"
       JOIN "isp_plan" p ON p.id = ss."planId"
       WHERE ss."organizationId" = $1
       ORDER BY ss."createdAt" DESC LIMIT 300`, [session.organizationId])
    return NextResponse.json({ subscriptions: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { subscriberId, planId, monthlyFee, routerSerial, notes } = b || {}
    if (!subscriberId || !planId || monthlyFee == null) return NextResponse.json({ error: 'subscriberId, planId, monthlyFee required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "isp_subscription"
       (id, "organizationId", "subscriberId", "planId", "monthlyFee", "routerSerial",
        notes, status, "startDate", "installationAt", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE',NOW(),NOW(),NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, subscriberId, planId, Number(monthlyFee), routerSerial || null, notes || null])
    return NextResponse.json({ subscription: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[isp subs POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, status, endDate } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const res = await pool.query(
      `UPDATE "isp_subscription" SET status = $1, "endDate" = COALESCE($2::timestamp, "endDate"), "updatedAt" = NOW()
       WHERE id = $3 AND "organizationId" = $4 RETURNING *`,
      [status, endDate || null, id, session.organizationId])
    if (!res.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ subscription: res.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}