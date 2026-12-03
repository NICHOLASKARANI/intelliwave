export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = s.organizationId
    const [proj, active, tasks, inspections, boq, subs] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM "ConstructionProject" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "ConstructionProject" WHERE "organizationId"=$1 AND status='ACTIVE'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status<>'DONE' AND status<>'CANCELLED')::int AS open FROM "ConstructionTask" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE result='FAILED')::int AS failed FROM "ConstructionInspection" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COALESCE(SUM("totalKes"),0)::float AS total FROM "ConstructionBoqItem" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "ConstructionSubcontractor" WHERE "organizationId"=$1 AND status='ACTIVE'`, [org]),
    ])
    return NextResponse.json({
      projects: proj.rows[0].total,
      activeProjects: active.rows[0].total,
      tasksTotal: tasks.rows[0].total,
      tasksOpen: tasks.rows[0].open,
      inspectionsTotal: inspections.rows[0].total,
      inspectionsFailed: inspections.rows[0].failed,
      boqTotalKes: boq.rows[0].total,
      subcontractorsActive: subs.rows[0].total,
    })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}