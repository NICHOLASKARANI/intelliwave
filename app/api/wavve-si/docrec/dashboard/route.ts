export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = session.organizationId
    const [policies, assignments, legalHolds, controls] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM "doc_retention_policy" WHERE "organizationId" = $1 AND "isActive" = TRUE`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "doc_retention_assignment" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "doc_retention_assignment" WHERE "organizationId" = $1 AND "legalHold" = TRUE`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "doc_access_control" WHERE "organizationId" = $1`, [org]),
    ])
    return NextResponse.json({
      activePolicies: policies.rows[0].c,
      activeAssignments: assignments.rows[0].c,
      legalHolds: legalHolds.rows[0].c,
      aclEntries: controls.rows[0].c,
    })
  } catch (e: any) {
    console.error('[docrec dashboard]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}