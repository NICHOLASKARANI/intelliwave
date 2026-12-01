export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  status: z.enum(['RESERVED','CONFIRMED','PICKED_UP','RETURNED','CANCELLED','NO_SHOW']).optional(),
  paymentStatus: z.enum(['PENDING','PARTIAL','PAID','REFUNDED']).optional(),
  driverId: z.string().nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(
      `SELECT r.*, c.name AS "customerName", c.phone AS "customerPhone", c.email AS "customerEmail",
              v.registration AS "vehicleReg", v.make AS "vehicleMake", v.model AS "vehicleModel",
              d.name AS "driverName", d.phone AS "driverPhone"
       FROM "RentalReservation" r
       LEFT JOIN "RentalCustomer" c ON c.id=r."customerId"
       LEFT JOIN "RentalVehicle" v ON v.id=r."vehicleId"
       LEFT JOIN "RentalDriver" d ON d.id=r."driverId"
       WHERE r.id=$1 AND r."organizationId"=$2`, [params.id, s.organizationId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const docs = await pool.query(`SELECT * FROM "RentalDocument" WHERE "reservationId"=$1 ORDER BY "createdAt" DESC`, [params.id])
    return NextResponse.json({ reservation: r.rows[0], documents: docs.rows })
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
    for (const k of ['status','paymentStatus','driverId','notes'] as const) { if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) } }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "RentalReservation" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const updated = r.rows[0]
    // sync vehicle status on state transitions
    if (d.status === 'PICKED_UP') {
      await pool.query(`UPDATE "RentalVehicle" SET status='RENTED', "updatedAt"=NOW() WHERE id=$1 AND "organizationId"=$2`, [updated.vehicleId, s.organizationId])
    } else if (d.status === 'RETURNED' || d.status === 'CANCELLED') {
      await pool.query(`UPDATE "RentalVehicle" SET status='AVAILABLE', "updatedAt"=NOW() WHERE id=$1 AND "organizationId"=$2`, [updated.vehicleId, s.organizationId])
    }
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'RentalReservation', entityId: params.id }) } catch {}
    return NextResponse.json({ reservation: updated })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}