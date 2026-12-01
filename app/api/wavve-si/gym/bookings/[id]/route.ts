export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  status: z.enum(['BOOKED','ATTENDED','NO_SHOW','CANCELLED']).optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`SELECT b.*, m.name AS "memberName", c.name AS "className", c."startAt" AS "classStartAt" FROM "GymBooking" b LEFT JOIN "GymMember" m ON m.id=b."memberId" LEFT JOIN "GymClass" c ON c.id=b."classId" WHERE b.id=$1 AND b."organizationId"=$2`, [params.id, s.organizationId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ booking: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = PatchSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    const d = parsed.data
    if (!d.status) return NextResponse.json({ error: 'status required' }, { status: 400 })
    const cur = await pool.query(`SELECT * FROM "GymBooking" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (cur.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const before = cur.rows[0]
    const sets = [`status = $1`, `"updatedAt" = NOW()`]
    const vals: any[] = [d.status]
    if (d.status === 'ATTENDED') { sets.push(`"attendedAt" = NOW()`); }
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "GymBooking" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    // If transitioning from active booking to cancelled, decrement class bookedCount
    if ((d.status === 'CANCELLED') && (before.status === 'BOOKED')) {
      await pool.query(`UPDATE "GymClass" SET "bookedCount"=GREATEST(0,"bookedCount"-1),"updatedAt"=NOW() WHERE id=$1`, [before.classId])
    }
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'GymBooking', entityId: params.id }) } catch {}
    return NextResponse.json({ booking: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}