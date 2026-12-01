export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  registration: z.string().trim().min(1).max(30).optional(),
  make: z.string().trim().min(1).max(60).optional(),
  model: z.string().trim().min(1).max(60).optional(),
  year: z.number().int().nullable().optional(),
  category: z.enum(['SEDAN','SUV','VAN','PICKUP','LUXURY','BUS','MOTORBIKE']).optional(),
  transmission: z.enum(['AUTO','MANUAL']).optional(),
  fuelType: z.enum(['PETROL','DIESEL','ELECTRIC','HYBRID']).optional(),
  seats: z.number().int().min(1).max(60).optional(),
  dailyRateKes: z.number().nonnegative().optional(),
  mileageKm: z.number().int().nonnegative().optional(),
  status: z.enum(['AVAILABLE','RENTED','MAINTENANCE','RETIRED','RESERVED']).optional(),
  insuranceExpiry: z.string().datetime().nullable().optional(),
  inspectionExpiry: z.string().datetime().nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const v = await pool.query(`SELECT * FROM "RentalVehicle" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (v.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const res = await pool.query(`SELECT r.*, c.name AS "customerName", d.name AS "driverName" FROM "RentalReservation" r LEFT JOIN "RentalCustomer" c ON c.id=r."customerId" LEFT JOIN "RentalDriver" d ON d.id=r."driverId" WHERE r."vehicleId"=$1 AND r."organizationId"=$2 ORDER BY r."startAt" DESC LIMIT 30`, [params.id, s.organizationId])
    const mnt = await pool.query(`SELECT * FROM "RentalMaintenance" WHERE "vehicleId"=$1 AND "organizationId"=$2 ORDER BY "performedAt" DESC LIMIT 20`, [params.id, s.organizationId])
    return NextResponse.json({ vehicle: v.rows[0], recentReservations: res.rows, maintenanceHistory: mnt.rows })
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
    const map: Record<string,string> = { registration:'registration', make:'make', model:'model', year:'year', category:'category', transmission:'transmission', fuelType:'fuelType', seats:'seats', dailyRateKes:'dailyRateKes', mileageKm:'mileageKm', status:'status', notes:'notes' }
    for (const k of Object.keys(map)) { if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${map[k]}" = $${vals.length}`) } }
    if (d.insuranceExpiry !== undefined) { vals.push(d.insuranceExpiry); sets.push(`"insuranceExpiry" = $${vals.length}::timestamp`) }
    if (d.inspectionExpiry !== undefined) { vals.push(d.inspectionExpiry); sets.push(`"inspectionExpiry" = $${vals.length}::timestamp`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "RentalVehicle" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'RentalVehicle', entityId: params.id }) } catch {}
    return NextResponse.json({ vehicle: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const active = await pool.query(`SELECT COUNT(*)::int AS c FROM "RentalReservation" WHERE "vehicleId"=$1 AND status IN ('RESERVED','CONFIRMED','PICKED_UP')`, [params.id])
    if (active.rows[0].c > 0) return NextResponse.json({ error: 'Cannot delete: vehicle has active reservations' }, { status: 409 })
    const r = await pool.query(`DELETE FROM "RentalVehicle" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'RentalVehicle', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}