export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['s."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`s.status = $${params.length}`) }

    const res = await pool.query(
      `SELECT s.*, v."registrationNumber" AS "vehicleReg"
       FROM "FleetShipment" s LEFT JOIN "FleetVehicle" v ON v.id = s."vehicleId"
       WHERE ${where.join(' AND ')}
       ORDER BY s."createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ shipments: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { vehicleId, customerName, customerPhone, originAddress, destinationAddress, cargoDescription, weightKg, freightAmount, pickupAt, deliveryAt, trackingNumber, notes } = body || {}
    if (!customerName) return NextResponse.json({ error: 'customerName required' }, { status: 400 })

    const today = new Date()
    const year = today.getFullYear()
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "FleetShipment" WHERE "organizationId" = $1 AND "shipmentNumber" LIKE $2`,
      [session.organizationId, `SHP-${year}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const shipmentNumber = `SHP-${year}-${seq}`

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "FleetShipment"
       (id, "organizationId", "shipmentNumber", "vehicleId", "customerName", "customerPhone", "originAddress", "destinationAddress",
        "cargoDescription", "weightKg", "freightAmount", currency, "pickupAt", "deliveryAt", status, "trackingNumber", notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'KES',$12::timestamp,$13::timestamp,'PENDING',$14,$15,$16,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, shipmentNumber, vehicleId || null, customerName, customerPhone || null,
       originAddress || null, destinationAddress || null, cargoDescription || null, weightKg || null, freightAmount || null,
       pickupAt || null, deliveryAt || null, trackingNumber || null, notes || null, session.userId])
    return NextResponse.json({ shipment: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[shipment POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}