export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  trainerId: z.string().nullable().optional(),
  category: z.enum(['STRENGTH','YOGA','PILATES','HIIT','CARDIO','CROSSFIT','SPIN','GENERAL']).optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
  capacity: z.number().int().positive().max(500).optional(),
  location: z.string().max(200).nullable().optional(),
  status: z.enum(['SCHEDULED','IN_PROGRESS','COMPLETED','CANCELLED']).optional(),
  notes: z.string().max(1000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const c = await pool.query(`SELECT c.*, t.name AS "trainerName" FROM "GymClass" c LEFT JOIN "GymTrainer" t ON t.id=c."trainerId" WHERE c.id=$1 AND c."organizationId"=$2`, [params.id, s.organizationId])
    if (c.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const bks = await pool.query(`SELECT b.*, m.name AS "memberName", m.phone AS "memberPhone" FROM "GymBooking" b LEFT JOIN "GymMember" m ON m.id=b."memberId" WHERE b."classId"=$1 ORDER BY b."bookedAt" ASC`, [params.id])
    return NextResponse.json({ gymClass: c.rows[0], bookings: bks.rows })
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
    for (const k of ['name','trainerId','category','capacity','location','status','notes'] as const) {
      if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (d.startAt !== undefined) { vals.push(d.startAt); sets.push(`"startAt" = $${vals.length}::timestamp`) }
    if (d.endAt !== undefined) { vals.push(d.endAt); sets.push(`"endAt" = $${vals.length}::timestamp`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "GymClass" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'GymClass', entityId: params.id }) } catch {}
    return NextResponse.json({ gymClass: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "GymClass" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'GymClass', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}