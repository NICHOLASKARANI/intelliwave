export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status'); const planId = req.nextUrl.searchParams.get('planId')
  const where = ['c."organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`c.status=$${params.length}`) }
  if (planId) { params.push(planId); where.push(`c."planId"=$${params.length}`) }
  const r = await pool.query(
    `SELECT c.*, p.name AS "planName", p.code AS "planCode"
     FROM "SubscriptionCycle" c LEFT JOIN "BillingPlan" p ON p.id = c."planId"
     WHERE ${where.join(' AND ')} ORDER BY c."currentPeriodEnd" ASC LIMIT 200`, params)
  return NextResponse.json({ cycles: r.rows })
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { planId, subscriptionId, customerId, periodStart, periodEnd, trialEndsAt, quantity, metadata } = b || {}
    if (!planId || !periodStart || !periodEnd) return NextResponse.json({ error: 'planId, periodStart, periodEnd required' }, { status: 400 })
    const plan = await pool.query(`SELECT * FROM "BillingPlan" WHERE id=$1 AND "organizationId"=$2`, [planId, s.organizationId])
    if (plan.rows.length === 0) return NextResponse.json({ error: 'Plan not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const status = trialEndsAt ? 'TRIAL' : 'ACTIVE'
    const r = await pool.query(
      `INSERT INTO "SubscriptionCycle"
       (id,"organizationId","planId","subscriptionId","customerId",status,"currentPeriodStart","currentPeriodEnd","trialEndsAt",quantity,metadata,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, planId, subscriptionId || null, customerId || null, status,
       periodStart, periodEnd, trialEndsAt || null, quantity ?? 1, JSON.stringify(metadata || {})])
    return NextResponse.json({ cycle: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[cycle POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}