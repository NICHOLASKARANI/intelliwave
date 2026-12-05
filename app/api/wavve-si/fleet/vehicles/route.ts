export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }

    const res = await pool.query(
      `SELECT v.*,
              (SELECT COUNT(*) FROM "FleetFuelLog" f WHERE f."vehicleId" = v.id)::int AS "fuelLogCount",
              (SELECT COUNT(*) FROM "FleetShipment" s WHERE s."vehicleId" = v.id)::int AS "shipmentCount"
       FROM "FleetVehicle" v WHERE ${where.join(' AND ')}
       ORDER BY v."createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ vehicles: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { registrationNumber, make, model, year, vehicleType, capacityKg, fuelType, currentOdometerKm, assignedDriverName, insuranceExpiry, lastServiceDate, nextServiceDate, notes } = body || {}
    if (!registrationNumber) return NextResponse.json({ error: 'registrationNumber required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "FleetVehicle"
       (id, "organizationId", "registrationNumber", make, model, year, "vehicleType", "capacityKg", "fuelType", "currentOdometerKm",
        status, "assignedDriverName", "insuranceExpiry", "lastServiceDate", "nextServiceDate", notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'ACTIVE',$11,$12::timestamp,$13::timestamp,$14::timestamp,$15,$16,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, registrationNumber, make || null, model || null, year ? parseInt(year) : null,
       vehicleType || 'TRUCK', capacityKg || null, fuelType || 'DIESEL', currentOdometerKm ? parseInt(currentOdometerKm) : null,
       assignedDriverName || null, insuranceExpiry || null, lastServiceDate || null, nextServiceDate || null, notes || null, session.userId])
    return NextResponse.json({ vehicle: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[vehicle POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}