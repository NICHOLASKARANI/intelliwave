export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status'); const q = sp.get('q')
    const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status=$${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR code ILIKE $${params.length})`) }
    const rows = await pool.query(
      `SELECT p.*,
        (SELECT COUNT(*)::int FROM "SubscriptionCycle" c WHERE c."planId"=p.id AND c.status='ACTIVE') AS "activeSubscriptions",
        (SELECT COUNT(*)::int FROM "BillingPlanTier" t WHERE t."planId"=p.id) AS "tierCount"
       FROM "BillingPlan" p WHERE ${where.join(' AND ')} ORDER BY p."createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ plans: rows.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { code, name, description, billingModel, interval, basePriceKes, trialDays, graceDays, prorationPolicy, tiers, metadata } = b || {}
    if (!code || !name) return NextResponse.json({ error: 'code and name required' }, { status: 400 })
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const id = require('crypto').randomUUID()
      await client.query(
        `INSERT INTO "BillingPlan"
         (id,"organizationId",code,name,description,"billingModel",interval,"basePriceKes","trialDays","graceDays","prorationPolicy",status,metadata,"createdBy","createdAt","updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'ACTIVE',$12::jsonb,$13,NOW(),NOW())`,
        [id, s.organizationId, code.trim(), name.trim(), description || null,
         billingModel || 'FLAT', interval || 'MONTHLY', basePriceKes ?? 0,
         trialDays ?? 0, graceDays ?? 3, prorationPolicy || 'PRORATED',
         JSON.stringify(metadata || {}), s.userId])
      if (Array.isArray(tiers)) {
        for (const t of tiers) {
          await client.query(
            `INSERT INTO "BillingPlanTier" (id,"organizationId","planId","fromUnit","toUnit","unitPriceKes","flatFeeKes","createdAt")
             VALUES ($1,$2,$3,$4,$5,$6,$7,NOW())`,
            [require('crypto').randomUUID(), s.organizationId, id,
             Number(t.fromUnit || 0), t.toUnit != null ? Number(t.toUnit) : null,
             Number(t.unitPriceKes || 0), Number(t.flatFeeKes || 0)])
        }
      }
      await client.query('COMMIT')
      const r = await pool.query(`SELECT * FROM "BillingPlan" WHERE id=$1`, [id])
      return NextResponse.json({ plan: r.rows[0] }, { status: 201 })
    } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
  } catch (e: any) { console.error('[plan POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}