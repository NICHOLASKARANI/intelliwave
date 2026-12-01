export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  email: z.string().email().nullable().optional().or(z.literal('').transform(() => null)),
  phone: z.string().max(30).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
  loyaltyTier: z.enum(['NONE','BRONZE','SILVER','GOLD','PLATINUM']).optional(),
  pointsDelta: z.number().int().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const cl = await pool.query(`SELECT * FROM "SalonClient" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (cl.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const appts = await pool.query(`SELECT a.*, st.name AS "staffName", sv.name AS "serviceName" FROM "SalonAppointment" a LEFT JOIN "SalonStaff" st ON st.id=a."staffId" LEFT JOIN "SalonService" sv ON sv.id=a."serviceId" WHERE a."clientId"=$1 AND a."organizationId"=$2 ORDER BY a."startAt" DESC LIMIT 30`, [params.id, s.organizationId])
    const totalSpent = await pool.query(`SELECT COALESCE(SUM("priceKes"),0)::float AS total, COUNT(*)::int AS cnt FROM "SalonAppointment" WHERE "clientId"=$1 AND "organizationId"=$2 AND status='COMPLETED'`, [params.id, s.organizationId])
    return NextResponse.json({ client: cl.rows[0], recentAppointments: appts.rows, stats: totalSpent.rows[0] })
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
    for (const k of ['name','email','phone','notes','loyaltyTier'] as const) {
      if (d[k] !== undefined) { vals.push(d[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (d.pointsDelta !== undefined) { vals.push(d.pointsDelta); sets.push(`"loyaltyPoints" = GREATEST(0, "loyaltyPoints" + $${vals.length})`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "SalonClient" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'SalonClient', entityId: params.id, changes: d }) } catch {}
    return NextResponse.json({ client: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const upcoming = await pool.query(`SELECT COUNT(*)::int AS c FROM "SalonAppointment" WHERE "clientId"=$1 AND status IN ('BOOKED','CONFIRMED') AND "startAt" > NOW()`, [params.id])
    if (upcoming.rows[0].c > 0) return NextResponse.json({ error: 'Cannot delete: client has upcoming appointments' }, { status: 409 })
    const r = await pool.query(`DELETE FROM "SalonClient" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'SalonClient', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}