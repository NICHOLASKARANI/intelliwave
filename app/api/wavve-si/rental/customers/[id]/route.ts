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
  idNumber: z.string().max(60).nullable().optional(),
  driverLicense: z.string().max(60).nullable().optional(),
  licenseExpiry: z.string().datetime().nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const c = await pool.query(`SELECT * FROM "RentalCustomer" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (c.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const res = await pool.query(`SELECT r.*, v.registration AS "vehicleReg", v.make AS "vehicleMake", v.model AS "vehicleModel", d.name AS "driverName" FROM "RentalReservation" r LEFT JOIN "RentalVehicle" v ON v.id=r."vehicleId" LEFT JOIN "RentalDriver" d ON d.id=r."driverId" WHERE r."customerId"=$1 AND r."organizationId"=$2 ORDER BY r."startAt" DESC LIMIT 30`, [params.id, s.organizationId])
    const stats = await pool.query(`SELECT COUNT(*)::int AS cnt, COALESCE(SUM("totalKes"),0)::float AS total FROM "RentalReservation" WHERE "customerId"=$1 AND "organizationId"=$2 AND status='RETURNED'`, [params.id, s.organizationId])
    return NextResponse.json({ customer: c.rows[0], recentReservations: res.rows, stats: stats.rows[0] })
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
    for (const k of ['name','email','phone','idNumber','driverLicense','notes'] as const) { if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) } }
    if (d.licenseExpiry !== undefined) { vals.push(d.licenseExpiry); sets.push(`"licenseExpiry" = $${vals.length}::timestamp`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "RentalCustomer" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'RentalCustomer', entityId: params.id }) } catch {}
    return NextResponse.json({ customer: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const active = await pool.query(`SELECT COUNT(*)::int AS c FROM "RentalReservation" WHERE "customerId"=$1 AND status IN ('RESERVED','CONFIRMED','PICKED_UP')`, [params.id])
    if (active.rows[0].c > 0) return NextResponse.json({ error: 'Cannot delete: customer has active reservations' }, { status: 409 })
    const r = await pool.query(`DELETE FROM "RentalCustomer" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'RentalCustomer', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}