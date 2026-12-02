export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = session.organizationId
    const [items, openEcrs, pendingTests, specs] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM "plm_item" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "plm_ecr" WHERE "organizationId" = $1 AND status IN ('DRAFT','SUBMITTED','APPROVED')`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "plm_quality_test" WHERE "organizationId" = $1 AND result = 'PENDING'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "plm_specification" WHERE "organizationId" = $1`, [org]),
    ])
    return NextResponse.json({
      activeItems: items.rows[0].c,
      openEcrs: openEcrs.rows[0].c,
      pendingTests: pendingTests.rows[0].c,
      totalSpecifications: specs.rows[0].c,
    })
  } catch (e: any) {
    console.error('[plm dashboard]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}