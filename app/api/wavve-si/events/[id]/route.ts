export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const ev = await pool.query(`SELECT * FROM "evt_event" WHERE id = $1 AND "organizationId" = $2`, [params.id, session.organizationId])
    if (!ev.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const [tickets, regs, sessions, speakers] = await Promise.all([
      pool.query(`SELECT * FROM "evt_ticket_type" WHERE "eventId" = $1 ORDER BY price`, [params.id]),
      pool.query(`SELECT * FROM "evt_registration" WHERE "eventId" = $1 ORDER BY "createdAt" DESC`, [params.id]),
      pool.query(`SELECT * FROM "evt_session" WHERE "eventId" = $1 ORDER BY "startTime"`, [params.id]),
      pool.query(`SELECT * FROM "evt_speaker" WHERE "eventId" = $1 ORDER BY "fullName"`, [params.id]),
    ])
    return NextResponse.json({
      event: ev.rows[0],
      ticketTypes: tickets.rows,
      registrations: regs.rows,
      sessions: sessions.rows,
      speakers: speakers.rows,
    })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const allowed = ['title','description','type','venue','virtual','startDate','endDate','capacity','status','imageUrl','notes']
    const sets: string[] = []
    const vals: any[] = []
    for (const k of allowed) { if (b[k] !== undefined) { vals.push(b[k]); sets.push(`"${k}" = $${vals.length}`) } }
    if (!sets.length) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id, session.organizationId)
    const r = await pool.query(
      `UPDATE "evt_event" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ event: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}