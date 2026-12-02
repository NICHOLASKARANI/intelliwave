export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const eventId = req.nextUrl.searchParams.get('eventId') || ''
    const where = ['r."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (eventId) { params.push(eventId); where.push(`r."eventId" = $${params.length}`) }
    const res = await pool.query(
      `SELECT r.*, e.title AS "eventTitle", t.name AS "ticketName"
       FROM "evt_registration" r
       JOIN "evt_event" e ON e.id = r."eventId"
       LEFT JOIN "evt_ticket_type" t ON t.id = r."ticketTypeId"
       WHERE ${where.join(' AND ')} ORDER BY r."createdAt" DESC LIMIT 500`, params)
    return NextResponse.json({ registrations: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { eventId, ticketTypeId, attendeeName, attendeeEmail, attendeePhone, quantity, totalAmount, paymentMethod } = b || {}
    if (!eventId || !attendeeName) return NextResponse.json({ error: 'eventId and attendeeName required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const qty = Number(quantity) || 1
    const total = Number(totalAmount) || 0
    const res = await pool.query(
      `INSERT INTO "evt_registration"
       (id, "organizationId", "eventId", "ticketTypeId", "attendeeName", "attendeeEmail", "attendeePhone",
        quantity, "totalAmount", "paymentStatus", status, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'UNPAID','CONFIRMED',NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, eventId, ticketTypeId || null, attendeeName,
       attendeeEmail || null, attendeePhone || null, qty, total])
    if (ticketTypeId) {
      await pool.query(`UPDATE "evt_ticket_type" SET "soldCount" = "soldCount" + $1 WHERE id = $2 AND "organizationId" = $3`, [qty, ticketTypeId, session.organizationId])
    }
    return NextResponse.json({ registration: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, paymentStatus, paymentRef, status } = b || {}
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    const sets: string[] = []
    const vals: any[] = []
    if (paymentStatus) { vals.push(paymentStatus); sets.push(`"paymentStatus" = $${vals.length}`) }
    if (paymentRef !== undefined) { vals.push(paymentRef); sets.push(`"paymentRef" = $${vals.length}`) }
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (!sets.length) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(id, session.organizationId)
    const r = await pool.query(
      `UPDATE "evt_registration" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ registration: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}