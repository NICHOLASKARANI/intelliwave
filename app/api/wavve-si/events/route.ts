export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status') || ''
    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    const res = await pool.query(
      `SELECT e.*, (
        SELECT COUNT(*)::int FROM "evt_registration" r WHERE r."eventId" = e.id
      ) AS "registrationCount"
       FROM "evt_event" e WHERE ${where.join(' AND ')}
       ORDER BY e."startDate" DESC LIMIT 300`, params)
    return NextResponse.json({ events: res.rows, total: res.rows.length })
  } catch (e: any) {
    console.error('[events GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { title, description, type, venue, virtual, startDate, endDate, capacity, imageUrl, notes } = b || {}
    if (!title || !startDate || !endDate) return NextResponse.json({ error: 'title, startDate, endDate required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "evt_event"
       (id, "organizationId", title, description, type, venue, virtual, "startDate", "endDate",
        capacity, status, "imageUrl", notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'PLANNING',$11,$12,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, title, description || null, type || 'CONFERENCE', venue || null,
       !!virtual, startDate, endDate, capacity != null ? Number(capacity) : null, imageUrl || null, notes || null])
    return NextResponse.json({ event: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[events POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}