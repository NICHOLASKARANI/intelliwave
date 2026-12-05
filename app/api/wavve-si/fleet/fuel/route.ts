export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const vehicleId = req.nextUrl.searchParams.get('vehicleId')
    const where = ['f."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (vehicleId) { params.push(vehicleId); where.push(`f."vehicleId" = $${params.length}`) }

    const res = await pool.query(
      `SELECT f.*, v."registrationNumber" AS "vehicleReg"
       FROM "FleetFuelLog" f LEFT JOIN "FleetVehicle" v ON v.id = f."vehicleId"
       WHERE ${where.join(' AND ')}
       ORDER BY f."filledAt" DESC LIMIT 200`, params)
    return NextResponse.json({ fuelLogs: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { vehicleId, litersFilled, costPerLiter, totalCost, odometerAtFillKm, fuelStation, filledBy, notes } = body || {}
    if (!vehicleId || !litersFilled) return NextResponse.json({ error: 'vehicleId and litersFilled required' }, { status: 400 })

    const liters = Number(litersFilled)
    const cost = costPerLiter ? Number(costPerLiter) : null
    const total = totalCost ? Number(totalCost) : (cost ? liters * cost : 0)

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "FleetFuelLog"
       (id, "organizationId", "vehicleId", "litersFilled", "costPerLiter", "totalCost", currency, "odometerAtFillKm", "fuelStation", "filledAt", "filledBy", notes, "createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,'KES',$7,$8,NOW(),$9,$10,NOW()) RETURNING *`,
      [id, session.organizationId, vehicleId, liters, cost, total, odometerAtFillKm ? parseInt(odometerAtFillKm) : null,
       fuelStation || null, filledBy || null, notes || null])
    return NextResponse.json({ fuelLog: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[fuel POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}