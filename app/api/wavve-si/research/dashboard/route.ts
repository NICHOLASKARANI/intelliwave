export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = session.organizationId
    const [projects, samples, tests, equipment] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM "res_project" WHERE "organizationId" = $1 AND status IN ('PLANNING','ACTIVE')`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "res_sample" WHERE "organizationId" = $1 AND status = 'AVAILABLE'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "res_test" WHERE "organizationId" = $1 AND status IN ('PENDING','IN_PROGRESS')`, [org]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "res_equipment" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [org]),
    ])
    return NextResponse.json({
      activeProjects: projects.rows[0].c,
      availableSamples: samples.rows[0].c,
      pendingTests: tests.rows[0].c,
      activeEquipment: equipment.rows[0].c,
    })
  } catch (e: any) {
    console.error('[res dashboard]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}