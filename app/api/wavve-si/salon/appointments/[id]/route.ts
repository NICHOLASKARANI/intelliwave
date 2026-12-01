export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  status: z.enum(['BOOKED','CONFIRMED','IN_PROGRESS','COMPLETED','CANCELLED','NO_SHOW']).optional(),
  notes: z.string().max(1000).nullable().optional(),
  staffId: z.string().nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(
      `SELECT a.*, c.name AS "clientName", c.phone AS "clientPhone", c.email AS "clientEmail",
              st.name AS "staffName", sv.name AS "serviceName", sv.category AS "serviceCategory"
       FROM "SalonAppointment" a
       LEFT JOIN "SalonClient" c ON c.id = a."clientId"
       LEFT JOIN "SalonStaff" st ON st.id = a."staffId"
       LEFT JOIN "SalonService" sv ON sv.id = a."serviceId"
       WHERE a.id=$1 AND a."organizationId"=$2`, [params.id, s.organizationId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ appointment: r.rows[0] })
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
    if (d.notes !== undefined) { vals.push(d.notes); sets.push(`notes = $${vals.length}`) }
    if (d.staffId !== undefined) { vals.push(d.staffId); sets.push(`"staffId" = $${vals.length}`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "SalonAppointment" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // Award loyalty points when COMPLETED
    if (d.status === 'COMPLETED') {
      const appt = r.rows[0]
      const points = Math.floor(Number(appt.priceKes) / 100)
      if (points > 0) {
        await pool.query(`UPDATE "SalonClient" SET "loyaltyPoints" = "loyaltyPoints" + $1, "updatedAt" = NOW() WHERE id=$2 AND "organizationId"=$3`, [points, appt.clientId, s.organizationId])
      }
    }
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'SalonAppointment', entityId: params.id, changes: d }) } catch {}
    return NextResponse.json({ appointment: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}