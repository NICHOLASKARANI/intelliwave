export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT s.*, i.name AS "itemName" FROM "plm_specification" s
       JOIN "plm_item" i ON i.id = s."itemId"
       WHERE s."organizationId" = $1 ORDER BY s."createdAt" DESC LIMIT 300`, [session.organizationId])
    return NextResponse.json({ specifications: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { itemId, name, category, targetValue, minValue, maxValue, unit, testMethod, isMandatory, notes } = b || {}
    if (!itemId || !name) return NextResponse.json({ error: 'itemId and name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "plm_specification"
       (id, "organizationId", "itemId", name, category, "targetValue", "minValue", "maxValue",
        unit, "testMethod", "isMandatory", notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, itemId, name, category || null, targetValue || null,
       minValue || null, maxValue || null, unit || null, testMethod || null, isMandatory !== false, notes || null])
    return NextResponse.json({ specification: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}