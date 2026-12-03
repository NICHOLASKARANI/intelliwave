export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = session.organizationId
    const [assets, openIncidents, pendingChanges, openVulns] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM "itsm_asset" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "itsm_incident" WHERE "organizationId" = $1 AND status IN ('OPEN','ACKNOWLEDGED','IN_PROGRESS')`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "itsm_change" WHERE "organizationId" = $1 AND status IN ('DRAFT','SUBMITTED','APPROVED','SCHEDULED')`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "itsm_vulnerability" WHERE "organizationId" = $1 AND status = 'OPEN'`, [org]),
    ])
    return NextResponse.json({
      activeAssets: assets.rows[0].c,
      openIncidents: openIncidents.rows[0].c,
      pendingChanges: pendingChanges.rows[0].c,
      openVulnerabilities: openVulns.rows[0].c,
    })
  } catch (e: any) {
    console.error('[itsm dashboard]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}