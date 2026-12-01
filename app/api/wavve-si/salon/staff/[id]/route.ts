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
  role: z.enum(['STYLIST','THERAPIST','NAIL_TECH','MANAGER','RECEPTIONIST']).optional(),
  commissionPct: z.number().min(0).max(100).optional(),
  isActive: z.boolean().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const st = await pool.query(`SELECT * FROM "SalonStaff" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (st.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const appts = await pool.query(`SELECT a.*, c.name AS "clientName", sv.name AS "serviceName" FROM "SalonAppointment" a LEFT JOIN "SalonClient" c ON c.id=a."clientId" LEFT JOIN "SalonService" sv ON sv.id=a."serviceId" WHERE a."staffId"=$1 AND a."organizationId"=$2 ORDER BY a."startAt" DESC LIMIT 30`, [params.id, s.organizationId])
    return NextResponse.json({ staffMember: st.rows[0], recentAppointments: appts.rows })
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
    for (const k of ['name','email','phone','role','commissionPct','isActive'] as const) {
      if (d[k] !== undefined) { vals.push(d[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "SalonStaff" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'SalonStaff', entityId: params.id, changes: d }) } catch {}
    return NextResponse.json({ staffMember: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const upcoming = await pool.query(`SELECT COUNT(*)::int AS c FROM "SalonAppointment" WHERE "staffId"=$1 AND status IN ('BOOKED','CONFIRMED') AND "startAt" > NOW()`, [params.id])
    if (upcoming.rows[0].c > 0) return NextResponse.json({ error: 'Cannot delete: staff has upcoming appointments' }, { status: 409 })
    const r = await pool.query(`DELETE FROM "SalonStaff" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'SalonStaff', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}