export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT s.*, e.title AS "eventTitle", sp."fullName" AS "speakerName"
       FROM "evt_session" s
       JOIN "evt_event" e ON e.id = s."eventId"
       LEFT JOIN "evt_speaker" sp ON sp.id = s."speakerId"
       WHERE s."organizationId" = $1 ORDER BY s."startTime" DESC LIMIT 300`, [session.organizationId])
    return NextResponse.json({ sessions: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { eventId, title, description, room, startTime, endTime, capacity, speakerId } = b || {}
    if (!eventId || !title || !startTime || !endTime) return NextResponse.json({ error: 'eventId, title, startTime, endTime required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "evt_session"
       (id, "organizationId", "eventId", title, description, room, "startTime", "endTime",
        capacity, "speakerId", status, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'SCHEDULED',NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, eventId, title, description || null, room || null,
       startTime, endTime, capacity != null ? Number(capacity) : null, speakerId || null])
    return NextResponse.json({ session: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}