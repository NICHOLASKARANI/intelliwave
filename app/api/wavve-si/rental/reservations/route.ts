export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  vehicleId: z.string().min(1),
  customerId: z.string().min(1),
  driverId: z.string().optional().nullable(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  pickupLocation: z.string().max(200).optional().nullable(),
  returnLocation: z.string().max(200).optional().nullable(),
  depositKes: z.number().nonnegative().default(0),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const from = sp.get('from')
    const to = sp.get('to')
    const where = ['r."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`r.status = $${params.length}`) }
    if (from) { params.push(from); where.push(`r."startAt" >= $${params.length}::timestamp`) }
    if (to) { params.push(to); where.push(`r."startAt" <= $${params.length}::timestamp`) }
    const r = await pool.query(
      `SELECT r.*, c.name AS "customerName", c.phone AS "customerPhone",
              v.registration AS "vehicleReg", v.make AS "vehicleMake", v.model AS "vehicleModel",
              d.name AS "driverName"
       FROM "RentalReservation" r
       LEFT JOIN "RentalCustomer" c ON c.id=r."customerId"
       LEFT JOIN "RentalVehicle" v ON v.id=r."vehicleId"
       LEFT JOIN "RentalDriver" d ON d.id=r."driverId"
       WHERE ${where.join(' AND ')} ORDER BY r."startAt" DESC LIMIT 300`, params)
    return NextResponse.json({ reservations: r.rows })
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
    const start = new Date(d.startAt)
    const end = new Date(d.endAt)
    if (end <= start) return NextResponse.json({ error: 'End must be after start' }, { status: 400 })

    // verify vehicle + customer belong to org
    const v = await pool.query(`SELECT id, "dailyRateKes" FROM "RentalVehicle" WHERE id=$1 AND "organizationId"=$2`, [d.vehicleId, s.organizationId])
    if (v.rows.length === 0) return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 })
    const c = await pool.query(`SELECT id FROM "RentalCustomer" WHERE id=$1 AND "organizationId"=$2`, [d.customerId, s.organizationId])
    if (c.rows.length === 0) return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
    if (d.driverId) {
      const dr = await pool.query(`SELECT id FROM "RentalDriver" WHERE id=$1 AND "organizationId"=$2`, [d.driverId, s.organizationId])
      if (dr.rows.length === 0) return NextResponse.json({ error: 'Driver not found' }, { status: 404 })
    }

    // overlap check on vehicle
    const overlap = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "RentalReservation"
       WHERE "organizationId"=$1 AND "vehicleId"=$2 AND status IN ('RESERVED','CONFIRMED','PICKED_UP')
         AND NOT ("endAt" <= $3::timestamp OR "startAt" >= $4::timestamp)`,
      [s.organizationId, d.vehicleId, start.toISOString(), end.toISOString()]
    )
    if (overlap.rows[0].c > 0) return NextResponse.json({ error: 'Vehicle already reserved for that period' }, { status: 409 })

    // compute total: days * dailyRate
    const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86400000))
    const total = days * Number(v.rows[0].dailyRateKes)

    // generate reference
    const dateStr = new Date().toISOString().slice(0,10).replace(/-/g,'')
    const seq = await pool.query(`SELECT COUNT(*)::int AS c FROM "RentalReservation" WHERE "organizationId"=$1 AND "referenceNumber" LIKE $2`, [s.organizationId, `RNT-${dateStr}-%`])
    const referenceNumber = `RNT-${dateStr}-${String(seq.rows[0].c + 1).padStart(4,'0')}`

    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "RentalReservation"
       (id,"organizationId","referenceNumber","vehicleId","customerId","driverId","startAt","endAt","pickupLocation","returnLocation",status,"totalKes","depositKes","paymentStatus",notes,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7::timestamp,$8::timestamp,$9,$10,'RESERVED',$11,$12,'PENDING',$13,$14,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, referenceNumber, d.vehicleId, d.customerId, d.driverId || null, start.toISOString(), end.toISOString(), d.pickupLocation || null, d.returnLocation || null, total, d.depositKes, d.notes || null, s.userId]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'RentalReservation', entityId: id }) } catch {}
    return NextResponse.json({ reservation: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}