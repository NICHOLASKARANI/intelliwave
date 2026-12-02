export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const itemId = req.nextUrl.searchParams.get('itemId') || ''
    const where = ['r."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (itemId) { params.push(itemId); where.push(`r."itemId" = $${params.length}`) }
    const res = await pool.query(
      `SELECT r.*, i.name AS "itemName" FROM "plm_revision" r
       JOIN "plm_item" i ON i.id = r."itemId"
       WHERE ${where.join(' AND ')}
       ORDER BY r."revisionDate" DESC LIMIT 300`, params)
    return NextResponse.json({ revisions: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { itemId, revisionCode, description } = b || {}
    if (!itemId || !revisionCode) return NextResponse.json({ error: 'itemId and revisionCode required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "plm_revision"
       (id, "organizationId", "itemId", "revisionCode", description, status, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,'DRAFT',NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, itemId, revisionCode, description || null])
    return NextResponse.json({ revision: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[plm revisions POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, status, approvedBy, notes } = b || {}
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    const sets: string[] = []
    const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`); if (status === 'APPROVED') sets.push(`"approvedAt" = NOW()`) }
    if (approvedBy) { vals.push(approvedBy); sets.push(`"approvedBy" = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (!sets.length) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(id, session.organizationId)
    const r = await pool.query(
      `UPDATE "plm_revision" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ revision: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}