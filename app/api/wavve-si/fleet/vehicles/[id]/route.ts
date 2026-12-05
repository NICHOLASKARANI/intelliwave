export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "FleetVehicle" WHERE id = $1 AND "organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const [fuelRes, shipmentsRes] = await Promise.all([
      pool.query(`SELECT * FROM "FleetFuelLog" WHERE "vehicleId" = $1 ORDER BY "filledAt" DESC LIMIT 20`, [params.id]),
      pool.query(`SELECT * FROM "FleetShipment" WHERE "vehicleId" = $1 ORDER BY "createdAt" DESC LIMIT 20`, [params.id]),
    ])
    return NextResponse.json({ vehicle: res.rows[0], fuelLogs: fuelRes.rows, shipments: shipmentsRes.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const allowed = ['registrationNumber','make','model','year','vehicleType','capacityKg','fuelType','currentOdometerKm','status','assignedDriverName','insuranceExpiry','lastServiceDate','nextServiceDate','notes']
    const sets: string[] = []; const vals: any[] = []
    for (const k of allowed) {
      if (body[k] !== undefined) {
        const col = ['insuranceExpiry','lastServiceDate','nextServiceDate'].includes(k) ? `"${k}" = $${vals.length + 1}::timestamp` : `"${k}" = $${vals.length + 1}`
        vals.push(body[k]); sets.push(col)
      }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)
    const res = await pool.query(
      `UPDATE "FleetVehicle" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ vehicle: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}