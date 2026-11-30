export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status') || ''
    const where = ['t."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`t.status = $${params.length}`) }
    const res = await pool.query(
      `SELECT t.*, s."fullName" AS "subscriberName"
       FROM "isp_ticket" t
       LEFT JOIN "isp_subscriber" s ON s.id = t."subscriberId"
       WHERE ${where.join(' AND ')}
       ORDER BY
         CASE t.priority WHEN 'URGENT' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'NORMAL' THEN 3 ELSE 4 END,
         t."createdAt" DESC
       LIMIT 300`, params)
    return NextResponse.json({ tickets: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { subject, description, subscriberId, category, priority } = b || {}
    if (!subject) return NextResponse.json({ error: 'subject required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "isp_ticket"
       (id, "organizationId", "subscriberId", subject, description, category, priority, status, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,'OPEN',NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, subscriberId || null, subject, description || null,
       category || 'GENERAL', priority || 'NORMAL'])
    return NextResponse.json({ ticket: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, status, resolutionNotes, assignedTo } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = ['status = $1']
    const vals: any[] = [status]
    if (resolutionNotes !== undefined) { vals.push(resolutionNotes); sets.push(`"resolutionNotes" = $${vals.length}`) }
    if (assignedTo !== undefined) { vals.push(assignedTo); sets.push(`"assignedTo" = $${vals.length}`) }
    if (status === 'RESOLVED' || status === 'CLOSED') sets.push(`"resolvedAt" = NOW()`)
    sets.push(`"updatedAt" = NOW()`)
    vals.push(id, session.organizationId)
    const res = await pool.query(
      `UPDATE "isp_ticket" SET ${sets.join(', ')}
       WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!res.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ ticket: res.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}