export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT r.*, s."shipmentNumber" AS "shipmentNumber"
       FROM "FleetRoute" r LEFT JOIN "FleetShipment" s ON s.id = r."shipmentId"
       WHERE r."organizationId" = $1
       ORDER BY r."createdAt" DESC LIMIT 200`, [session.organizationId])
    return NextResponse.json({ routes: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { shipmentId, routeName, originAddress, destinationAddress, waypoints, distanceKm, estimatedHours, notes } = body || {}
    if (!routeName) return NextResponse.json({ error: 'routeName required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "FleetRoute"
       (id, "organizationId", "shipmentId", "routeName", "originAddress", "destinationAddress", waypoints, "distanceKm", "estimatedHours", status, notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'PLANNED',$10,$11,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, shipmentId || null, routeName, originAddress || null, destinationAddress || null,
       waypoints || null, distanceKm || null, estimatedHours || null, notes || null, session.userId])
    return NextResponse.json({ route: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[route POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}