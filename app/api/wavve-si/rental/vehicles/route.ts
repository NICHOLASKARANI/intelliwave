export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  registration: z.string().trim().min(1).max(30),
  make: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(60),
  year: z.number().int().min(1900).max(2100).optional().nullable(),
  category: z.enum(['SEDAN','SUV','VAN','PICKUP','LUXURY','BUS','MOTORBIKE']).default('SEDAN'),
  transmission: z.enum(['AUTO','MANUAL']).default('AUTO'),
  fuelType: z.enum(['PETROL','DIESEL','ELECTRIC','HYBRID']).default('PETROL'),
  seats: z.number().int().min(1).max(60).default(5),
  dailyRateKes: z.number().nonnegative(),
  mileageKm: z.number().int().nonnegative().default(0),
  insuranceExpiry: z.string().datetime().optional().nullable(),
  inspectionExpiry: z.string().datetime().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const category = sp.get('category')
    const q = sp.get('q')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (category) { params.push(category); where.push(`category = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(registration ILIKE $${params.length} OR make ILIKE $${params.length} OR model ILIKE $${params.length})`) }
    const r = await pool.query(`SELECT * FROM "RentalVehicle" WHERE ${where.join(' AND ')} ORDER BY make, model LIMIT 300`, params)
    return NextResponse.json({ vehicles: r.rows })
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
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "RentalVehicle"
       (id,"organizationId",registration,make,model,year,category,transmission,"fuelType",seats,"dailyRateKes",status,"mileageKm","insuranceExpiry","inspectionExpiry",notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'AVAILABLE',$12,$13::timestamp,$14::timestamp,$15,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.registration, d.make, d.model, d.year || null, d.category, d.transmission, d.fuelType, d.seats, d.dailyRateKes, d.mileageKm, d.insuranceExpiry || null, d.inspectionExpiry || null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'RentalVehicle', entityId: id }) } catch {}
    return NextResponse.json({ vehicle: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    if (e?.code === '23505') return NextResponse.json({ error: 'Registration already exists' }, { status: 409 })
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}