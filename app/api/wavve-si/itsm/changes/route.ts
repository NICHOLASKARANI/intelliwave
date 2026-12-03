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
      `SELECT c.*, a."assetTag", a.name AS "assetName" FROM "itsm_change" c
       LEFT JOIN "itsm_asset" a ON a.id = c."assetId"
       WHERE ${where.join(' AND ')} ORDER BY c."createdAt" DESC LIMIT 300`, params)
    return NextResponse.json({ changes: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { title, description, assetId, changeType, riskLevel, requestedBy, scheduledStart, scheduledEnd, rollbackPlan, testPlan } = b || {}
    if (!title) return NextResponse.json({ error: 'title required' }, { status: 400 })
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const cnt = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "itsm_change" WHERE "organizationId" = $1 AND "changeNumber" LIKE $2`,
      [session.organizationId, `CHG-${dateStr}-%`])
    const changeNumber = `CHG-${dateStr}-${String(cnt.rows[0].c + 1).padStart(3, '0')}`
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "itsm_change"
       (id, "organizationId", "changeNumber", title, description, "assetId", "changeType", "riskLevel", status,
        "requestedBy", "scheduledStart", "scheduledEnd", "rollbackPlan", "testPlan", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'DRAFT',$9,$10,$11,$12,$13,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, changeNumber, title, description || null, assetId || null,
       changeType || 'STANDARD', riskLevel || 'LOW', requestedBy || null,
       scheduledStart || null, scheduledEnd || null, rollbackPlan || null, testPlan || null])
    return NextResponse.json({ change: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, status, approvedBy } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = ['status = $1']
    const vals: any[] = [status]
    if (status === 'APPROVED') { if (approvedBy) { vals.push(approvedBy); sets.push(`"approvedBy" = $${vals.length}`) }; sets.push(`"approvedAt" = NOW()`) }
    if (status === 'IMPLEMENTED') sets.push(`"implementedAt" = NOW()`)
    sets.push(`"updatedAt" = NOW()`)
    vals.push(id, session.organizationId)
    const r = await pool.query(
      `UPDATE "itsm_change" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ change: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}