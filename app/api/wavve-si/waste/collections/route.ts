export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status') || ''
    const where = ['c."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`c.status = $${params.length}`) }
    const res = await pool.query(
      `SELECT c.*, cu.name AS "customerName", r.name AS "routeName"
       FROM "wst_collection" c
       JOIN "wst_customer" cu ON cu.id = c."customerId"
       LEFT JOIN "wst_route" r ON r.id = c."routeId"
       WHERE ${where.join(' AND ')} ORDER BY c."scheduledDate" DESC LIMIT 300`, params)
    return NextResponse.json({ collections: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { customerId, routeId, scheduledDate, wasteType, notes } = b || {}
    if (!customerId || !scheduledDate) return NextResponse.json({ error: 'customerId and scheduledDate required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "wst_collection"
       (id, "organizationId", "customerId", "routeId", "scheduledDate", "wasteType", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,'SCHEDULED',$7,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, customerId, routeId || null, scheduledDate,
       wasteType || 'GENERAL', notes || null])
    return NextResponse.json({ collection: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, status, weightKg, collectedBy, notes } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = ['status = $1']
    const vals: any[] = [status]
    if (status === 'COLLECTED') sets.push(`"collectedAt" = NOW()`)
    if (weightKg != null) { vals.push(Number(weightKg)); sets.push(`"weightKg" = $${vals.length}`) }
    if (collectedBy) { vals.push(collectedBy); sets.push(`"collectedBy" = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    sets.push(`"updatedAt" = NOW()`)
    vals.push(id, session.organizationId)
    const r = await pool.query(
      `UPDATE "wst_collection" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ collection: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}