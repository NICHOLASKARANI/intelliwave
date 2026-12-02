export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT s.*, e.title AS "eventTitle" FROM "evt_speaker" s
       JOIN "evt_event" e ON e.id = s."eventId"
       WHERE s."organizationId" = $1 ORDER BY s."fullName" LIMIT 300`, [session.organizationId])
    return NextResponse.json({ speakers: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { eventId, fullName, title, organization, bio, email, phone, photoUrl } = b || {}
    if (!eventId || !fullName) return NextResponse.json({ error: 'eventId and fullName required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "evt_speaker"
       (id, "organizationId", "eventId", "fullName", title, organization, bio, email, phone, "photoUrl", "sessionCount", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,0,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, eventId, fullName, title || null, organization || null,
       bio || null, email || null, phone || null, photoUrl || null])
    return NextResponse.json({ speaker: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}