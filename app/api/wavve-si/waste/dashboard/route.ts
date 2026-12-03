export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = session.organizationId
    const [customers, pendingCollections, recycledKg, revenue] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM "wst_customer" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "wst_collection" WHERE "organizationId" = $1 AND status = 'SCHEDULED'`, [org]),
      pool.query(`SELECT COALESCE(SUM("weightKg"),0)::float AS s FROM "wst_recycling_batch" WHERE "organizationId" = $1`, [org]),
      pool.query(`SELECT COALESCE(SUM(revenue),0)::float AS s FROM "wst_recycling_batch" WHERE "organizationId" = $1`, [org]),
    ])
    return NextResponse.json({
      activeCustomers: customers.rows[0].c,
      pendingCollections: pendingCollections.rows[0].c,
      totalRecycledKg: recycledKg.rows[0].s,
      recyclingRevenue: revenue.rows[0].s,
    })
  } catch (e: any) {
    console.error('[waste dashboard]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}