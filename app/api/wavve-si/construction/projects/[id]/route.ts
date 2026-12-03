export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  clientName: z.string().max(120).nullable().optional(),
  location: z.string().max(200).nullable().optional(),
  budgetKes: z.number().nonnegative().nullable().optional(),
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
  status: z.enum(['PLANNING','ACTIVE','ON_HOLD','COMPLETED','CANCELLED']).optional(),
  description: z.string().max(2000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const p = await pool.query(`SELECT * FROM "ConstructionProject" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (p.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const [sites, schedules, tasks, boq, subs, inspections, totals] = await Promise.all([
      pool.query(`SELECT * FROM "ConstructionSite" WHERE "projectId"=$1 ORDER BY name`, [params.id]),
      pool.query(`SELECT * FROM "ConstructionSchedule" WHERE "projectId"=$1 ORDER BY "startDate"`, [params.id]),
      pool.query(`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status='DONE')::int AS done FROM "ConstructionTask" WHERE "projectId"=$1`, [params.id]),
      pool.query(`SELECT COALESCE(SUM("totalKes"),0)::float AS total FROM "ConstructionBoqItem" WHERE "projectId"=$1`, [params.id]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "ConstructionSubcontractor" WHERE "projectId"=$1 AND status='ACTIVE'`, [params.id]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "ConstructionInspection" WHERE "projectId"=$1`, [params.id]),
      pool.query(`SELECT COALESCE(SUM("contractKes"),0)::float AS total FROM "ConstructionSubcontractor" WHERE "projectId"=$1 AND status='ACTIVE'`, [params.id]),
    ])
    return NextResponse.json({
      project: p.rows[0], sites: sites.rows, schedules: schedules.rows,
      taskStats: tasks.rows[0], boqTotalKes: boq.rows[0].total,
      activeSubcontractors: subs.rows[0].total, inspectionCount: inspections.rows[0].total,
      subcontractorTotalKes: totals.rows[0].total
    })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = PatchSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    const d = parsed.data
    const sets: string[] = []; const vals: any[] = []
    for (const k of ['name','clientName','location','budgetKes','status','description'] as const) {
      if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (d.startDate !== undefined) { vals.push(d.startDate); sets.push(`"startDate" = $${vals.length}::timestamp`) }
    if (d.endDate !== undefined) { vals.push(d.endDate); sets.push(`"endDate" = $${vals.length}::timestamp`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "ConstructionProject" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'ConstructionProject', entityId: params.id }) } catch {}
    return NextResponse.json({ project: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "ConstructionProject" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'ConstructionProject', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}