export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "wst_recycling_batch" WHERE "organizationId" = $1 ORDER BY "createdAt" DESC LIMIT 200`, [session.organizationId])
    return NextResponse.json({ batches: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { materialType, weightKg, sourceNotes, destination, revenue, notes } = b || {}
    if (!materialType || weightKg == null) return NextResponse.json({ error: 'materialType and weightKg required' }, { status: 400 })
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const cnt = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "wst_recycling_batch" WHERE "organizationId" = $1 AND "batchNumber" LIKE $2`,
      [session.organizationId, `RB-${dateStr}-%`])
    const batchNumber = `RB-${dateStr}-${String(cnt.rows[0].c + 1).padStart(3, '0')}`
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "wst_recycling_batch"
       (id, "organizationId", "batchNumber", "materialType", "weightKg", "sourceNotes", destination, revenue, status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'COLLECTED',$9,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, batchNumber, materialType, Number(weightKg),
       sourceNotes || null, destination || null, revenue != null ? Number(revenue) : null, notes || null])
    return NextResponse.json({ batch: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, status, destination, revenue } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = ['status = $1']
    const vals: any[] = [status]
    if (status === 'PROCESSED') sets.push(`"processedAt" = NOW()`)
    if (destination !== undefined) { vals.push(destination); sets.push(`destination = $${vals.length}`) }
    if (revenue != null) { vals.push(Number(revenue)); sets.push(`revenue = $${vals.length}`) }
    sets.push(`"updatedAt" = NOW()`)
    vals.push(id, session.organizationId)
    const r = await pool.query(
      `UPDATE "wst_recycling_batch" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ batch: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}