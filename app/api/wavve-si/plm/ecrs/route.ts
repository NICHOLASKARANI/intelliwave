export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status') || ''
    const where = ['e."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`e.status = $${params.length}`) }
    const res = await pool.query(
      `SELECT e.*, i.name AS "itemName" FROM "plm_ecr" e
       JOIN "plm_item" i ON i.id = e."itemId"
       WHERE ${where.join(' AND ')} ORDER BY e."createdAt" DESC LIMIT 300`, params)
    return NextResponse.json({ ecrs: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { itemId, title, description, reason, priority, requestedBy } = b || {}
    if (!itemId || !title) return NextResponse.json({ error: 'itemId and title required' }, { status: 400 })
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const cnt = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "plm_ecr" WHERE "organizationId" = $1 AND "ecrNumber" LIKE $2`,
      [session.organizationId, `ECR-${dateStr}-%`])
    const ecrNumber = `ECR-${dateStr}-${String(cnt.rows[0].c + 1).padStart(3, '0')}`
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "plm_ecr"
       (id, "organizationId", "itemId", "ecrNumber", title, description, reason, priority, status, "requestedBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'DRAFT',$9,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, itemId, ecrNumber, title, description || null,
       reason || null, priority || 'NORMAL', requestedBy || null])
    return NextResponse.json({ ecr: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, status, approvedBy, notes } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = ['status = $1']
    const vals: any[] = [status]
    if (status === 'APPROVED') { sets.push(`"approvedAt" = NOW()`); if (approvedBy) { vals.push(approvedBy); sets.push(`"approvedBy" = $${vals.length}`) } }
    if (status === 'IMPLEMENTED') sets.push(`"implementedAt" = NOW()`)
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    sets.push(`"updatedAt" = NOW()`)
    vals.push(id, session.organizationId)
    const r = await pool.query(
      `UPDATE "plm_ecr" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ ecr: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}