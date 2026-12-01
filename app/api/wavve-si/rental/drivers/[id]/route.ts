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
  licenseNumber: z.string().max(60).nullable().optional(),
  licenseExpiry: z.string().datetime().nullable().optional(),
  status: z.enum(['ACTIVE','ON_TRIP','OFF_DUTY','INACTIVE']).optional(),
  notes: z.string().max(1000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const d = await pool.query(`SELECT * FROM "RentalDriver" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (d.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const res = await pool.query(`SELECT r.*, c.name AS "customerName", v.registration AS "vehicleReg" FROM "RentalReservation" r LEFT JOIN "RentalCustomer" c ON c.id=r."customerId" LEFT JOIN "RentalVehicle" v ON v.id=r."vehicleId" WHERE r."driverId"=$1 AND r."organizationId"=$2 ORDER BY r."startAt" DESC LIMIT 30`, [params.id, s.organizationId])
    return NextResponse.json({ driver: d.rows[0], recentReservations: res.rows })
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
    for (const k of ['name','email','phone','licenseNumber','status','notes'] as const) { if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) } }
    if (d.licenseExpiry !== undefined) { vals.push(d.licenseExpiry); sets.push(`"licenseExpiry" = $${vals.length}::timestamp`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "RentalDriver" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'RentalDriver', entityId: params.id }) } catch {}
    return NextResponse.json({ driver: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "RentalDriver" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'RentalDriver', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}