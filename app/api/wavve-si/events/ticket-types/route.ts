export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const eventId = req.nextUrl.searchParams.get('eventId') || ''
    const where = ['t."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (eventId) { params.push(eventId); where.push(`t."eventId" = $${params.length}`) }
    const res = await pool.query(
      `SELECT t.*, e.title AS "eventTitle" FROM "evt_ticket_type" t
       JOIN "evt_event" e ON e.id = t."eventId"
       WHERE ${where.join(' AND ')} ORDER BY t.price`, params)
    return NextResponse.json({ ticketTypes: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { eventId, name, description, price, currency, quantity } = b || {}
    if (!eventId || !name || price == null) return NextResponse.json({ error: 'eventId, name, price required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "evt_ticket_type"
       (id, "organizationId", "eventId", name, description, price, currency, quantity, "soldCount", "isActive", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,0,TRUE,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, eventId, name, description || null,
       Number(price), currency || 'KES', quantity != null ? Number(quantity) : null])
    return NextResponse.json({ ticketType: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}