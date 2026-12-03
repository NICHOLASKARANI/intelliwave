export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status') || ''
    const where = ['i."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`i.status = $${params.length}`) }
    const res = await pool.query(
      `SELECT i.*, a."assetTag", a.name AS "assetName" FROM "itsm_incident" i
       LEFT JOIN "itsm_asset" a ON a.id = i."assetId"
       WHERE ${where.join(' AND ')}
       ORDER BY CASE i.severity WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 ELSE 4 END, i."reportedAt" DESC
       LIMIT 300`, params)
    return NextResponse.json({ incidents: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { title, description, assetId, category, severity, priority, reportedBy } = b || {}
    if (!title) return NextResponse.json({ error: 'title required' }, { status: 400 })
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const cnt = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "itsm_incident" WHERE "organizationId" = $1 AND "incidentNumber" LIKE $2`,
      [session.organizationId, `INC-${dateStr}-%`])
    const incidentNumber = `INC-${dateStr}-${String(cnt.rows[0].c + 1).padStart(3, '0')}`
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "itsm_incident"
       (id, "organizationId", "incidentNumber", title, description, "assetId", category, severity, priority, status, "reportedBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'OPEN',$10,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, incidentNumber, title, description || null, assetId || null,
       category || 'OTHER', severity || 'MEDIUM', priority || 'MEDIUM', reportedBy || null])
    return NextResponse.json({ incident: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, status, assignedTo, resolutionNotes, rootCause } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = ['status = $1']
    const vals: any[] = [status]
    if (status === 'ACKNOWLEDGED') sets.push(`"acknowledgedAt" = NOW()`)
    if (status === 'RESOLVED') sets.push(`"resolvedAt" = NOW()`)
    if (status === 'CLOSED') sets.push(`"closedAt" = NOW()`)
    if (assignedTo) { vals.push(assignedTo); sets.push(`"assignedTo" = $${vals.length}`) }
    if (resolutionNotes !== undefined) { vals.push(resolutionNotes); sets.push(`"resolutionNotes" = $${vals.length}`) }
    if (rootCause !== undefined) { vals.push(rootCause); sets.push(`"rootCause" = $${vals.length}`) }
    sets.push(`"updatedAt" = NOW()`)
    vals.push(id, session.organizationId)
    const r = await pool.query(
      `UPDATE "itsm_incident" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ incident: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}