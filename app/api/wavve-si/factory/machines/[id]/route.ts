export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  status: z.enum(['ACTIVE','IDLE','MAINTENANCE','FAULT','RETIRED']).optional(),
  healthScore: z.number().int().min(0).max(100).optional(),
  nextMaintenanceAt: z.string().datetime().nullable().optional(),
  location: z.string().max(200).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const m = await pool.query(`SELECT * FROM "Machine" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (m.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const [tr, ml, ma] = await Promise.all([
      pool.query(`SELECT * FROM "TelemetryReading" WHERE "machineId"=$1 ORDER BY "recordedAt" DESC LIMIT 50`, [params.id]),
      pool.query(`SELECT * FROM "MaintenanceLog" WHERE "machineId"=$1 ORDER BY "performedAt" DESC LIMIT 20`, [params.id]),
      pool.query(`SELECT * FROM "MaintenanceAlert" WHERE "machineId"=$1 ORDER BY "createdAt" DESC LIMIT 20`, [params.id]),
    ])
    return NextResponse.json({ machine: m.rows[0], telemetry: tr.rows, maintenanceLogs: ml.rows, alerts: ma.rows })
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
    const sets: string[] = []
    const vals: any[] = []
    if (d.status !== undefined) { vals.push(d.status); sets.push(`status = $${vals.length}`) }
    if (d.healthScore !== undefined) { vals.push(d.healthScore); sets.push(`"healthScore" = $${vals.length}`) }
    if (d.nextMaintenanceAt !== undefined) { vals.push(d.nextMaintenanceAt); sets.push(`"nextMaintenanceAt" = $${vals.length}::timestamp`) }
    if (d.location !== undefined) { vals.push(d.location); sets.push(`location = $${vals.length}`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "Machine" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'machine.updated', entityType: 'Machine', entityId: params.id }) } catch {}
    return NextResponse.json({ machine: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const active = await pool.query(`SELECT COUNT(*)::int AS c FROM "FactoryWorkOrder" WHERE "machineId"=$1 AND status IN ('PLANNED','IN_PROGRESS')`, [params.id])
    if (active.rows[0].c > 0) return NextResponse.json({ error: 'Cannot delete: machine has active work orders' }, { status: 409 })
    const r = await pool.query(`DELETE FROM "Machine" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'machine.deleted', entityType: 'Machine', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}