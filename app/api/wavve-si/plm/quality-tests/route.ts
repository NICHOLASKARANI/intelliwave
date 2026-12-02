export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT t.*, i.name AS "itemName" FROM "plm_quality_test" t
       JOIN "plm_item" i ON i.id = t."itemId"
       WHERE t."organizationId" = $1 ORDER BY t."createdAt" DESC LIMIT 300`, [session.organizationId])
    return NextResponse.json({ qualityTests: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { itemId, testCode, testName, testType, sampleSize, passedQty, failedQty, performedBy, findings } = b || {}
    if (!itemId || !testCode || !testName) return NextResponse.json({ error: 'itemId, testCode, testName required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "plm_quality_test"
       (id, "organizationId", "itemId", "testCode", "testName", "testType", "sampleSize",
        "passedQty", "failedQty", result, "performedBy", findings, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'PENDING',$10,$11,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, itemId, testCode, testName, testType || 'INSPECTION',
       sampleSize != null ? Number(sampleSize) : null, Number(passedQty) || 0,
       Number(failedQty) || 0, performedBy || null, findings || null])
    return NextResponse.json({ qualityTest: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, result, performedBy, findings, correctiveAction, notes } = b || {}
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    const sets: string[] = []
    const vals: any[] = []
    if (result) { vals.push(result); sets.push(`result = $${vals.length}`); sets.push(`"performedAt" = NOW()`) }
    if (performedBy) { vals.push(performedBy); sets.push(`"performedBy" = $${vals.length}`) }
    if (findings !== undefined) { vals.push(findings); sets.push(`findings = $${vals.length}`) }
    if (correctiveAction !== undefined) { vals.push(correctiveAction); sets.push(`"correctiveAction" = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (!sets.length) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(id, session.organizationId)
    const r = await pool.query(
      `UPDATE "plm_quality_test" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ qualityTest: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}