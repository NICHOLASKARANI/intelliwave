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
  gender: z.enum(['MALE','FEMALE','OTHER']).nullable().optional(),
  dateOfBirth: z.string().datetime().nullable().optional(),
  emergencyContact: z.string().max(200).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
  status: z.enum(['ACTIVE','FROZEN','CHURNED','INACTIVE']).optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const m = await pool.query(`SELECT * FROM "GymMember" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (m.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const [mems, bks, att] = await Promise.all([
      pool.query(`SELECT gm.*, p.name AS "planName" FROM "GymMembership" gm LEFT JOIN "GymPlan" p ON p.id=gm."planId" WHERE gm."memberId"=$1 ORDER BY gm."startAt" DESC LIMIT 10`, [params.id]),
      pool.query(`SELECT b.*, c.name AS "className", c."startAt" AS "classStartAt" FROM "GymBooking" b LEFT JOIN "GymClass" c ON c.id=b."classId" WHERE b."memberId"=$1 ORDER BY b."bookedAt" DESC LIMIT 20`, [params.id]),
      pool.query(`SELECT * FROM "GymAttendance" WHERE "memberId"=$1 ORDER BY "checkInAt" DESC LIMIT 20`, [params.id]),
    ])
    return NextResponse.json({ member: m.rows[0], memberships: mems.rows, bookings: bks.rows, attendance: att.rows })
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
    for (const k of ['name','email','phone','gender','emergencyContact','notes','status'] as const) {
      if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (d.dateOfBirth !== undefined) { vals.push(d.dateOfBirth); sets.push(`"dateOfBirth" = $${vals.length}::timestamp`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "GymMember" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'GymMember', entityId: params.id }) } catch {}
    return NextResponse.json({ member: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const active = await pool.query(`SELECT COUNT(*)::int AS c FROM "GymMembership" WHERE "memberId"=$1 AND status='ACTIVE'`, [params.id])
    if (active.rows[0].c > 0) return NextResponse.json({ error: 'Cannot delete: member has active memberships' }, { status: 409 })
    const r = await pool.query(`DELETE FROM "GymMember" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'GymMember', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}