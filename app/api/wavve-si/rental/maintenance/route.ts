export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  vehicleId: z.string().min(1),
  type: z.enum(['SERVICE','REPAIR','INSPECTION','TYRE','OIL_CHANGE','CLEANING']).default('SERVICE'),
  description: z.string().trim().min(1).max(500),
  costKes: z.number().nonnegative().optional().nullable(),
  odometer: z.number().int().nonnegative().optional().nullable(),
  garage: z.string().max(120).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const vehicleId = req.nextUrl.searchParams.get('vehicleId')
    const where = ['m."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (vehicleId) { params.push(vehicleId); where.push(`m."vehicleId" = $${params.length}`) }
    const r = await pool.query(
      `SELECT m.*, v.registration AS "vehicleReg", v.make AS "vehicleMake", v.model AS "vehicleModel"
       FROM "RentalMaintenance" m LEFT JOIN "RentalVehicle" v ON v.id=m."vehicleId"
       WHERE ${where.join(' AND ')} ORDER BY m."performedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ maintenances: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = CreateSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    const d = parsed.data
    const v = await pool.query(`SELECT id FROM "RentalVehicle" WHERE id=$1 AND "organizationId"=$2`, [d.vehicleId, s.organizationId])
    if (v.rows.length === 0) return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "RentalMaintenance" (id,"organizationId","vehicleId",type,description,"costKes","performedAt",odometer,garage,notes,"createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,NOW(),$7,$8,$9,NOW()) RETURNING *`,
      [id, s.organizationId, d.vehicleId, d.type, d.description, d.costKes ?? null, d.odometer ?? null, d.garage || null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'RentalMaintenance', entityId: id }) } catch {}
    return NextResponse.json({ maintenance: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}