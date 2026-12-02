export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const p = await pool.query(`SELECT * FROM "BillingPlan" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (p.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const tiers = await pool.query(`SELECT * FROM "BillingPlanTier" WHERE "planId"=$1 ORDER BY "fromUnit" ASC`, [params.id])
    const cycles = await pool.query(
      `SELECT c.*, (SELECT COUNT(*)::int FROM "SubscriptionInvoice" i WHERE i."cycleId"=c.id AND i.status='OPEN') AS "openInvoices"
       FROM "SubscriptionCycle" c WHERE c."planId"=$1 ORDER BY c."createdAt" DESC LIMIT 20`, [params.id])
    return NextResponse.json({ plan: p.rows[0], tiers: tiers.rows, cycles: cycles.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const sets: string[] = []; const vals: any[] = []
    for (const f of ['name','description','billingModel','interval','prorationPolicy','status']) {
      if (b[f] !== undefined) { vals.push(b[f]); sets.push(`"${f}" = $${vals.length}`) }
    }
    for (const f of ['basePriceKes','trialDays','graceDays']) {
      if (b[f] !== undefined) { vals.push(b[f]); sets.push(`"${f}" = $${vals.length}`) }
    }
    if (b.metadata !== undefined) { vals.push(JSON.stringify(b.metadata)); sets.push(`metadata = $${vals.length}::jsonb`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "BillingPlan" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ plan: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const active = await pool.query(`SELECT COUNT(*)::int AS c FROM "SubscriptionCycle" WHERE "planId"=$1 AND status IN ('ACTIVE','TRIAL','PAST_DUE')`, [params.id])
    if (active.rows[0].c > 0) return NextResponse.json({ error: 'Cannot delete: active subscriptions exist. Archive instead.' }, { status: 409 })
    const r = await pool.query(`DELETE FROM "BillingPlan" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}