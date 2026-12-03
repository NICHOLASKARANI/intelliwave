export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT t.*, s."sampleCode", s."sampleType", e.name AS "equipmentName",
              (SELECT COUNT(*)::int FROM "res_result" r WHERE r."testId" = t.id) AS "resultCount"
       FROM "res_test" t
       JOIN "res_sample" s ON s.id = t."sampleId"
       LEFT JOIN "res_equipment" e ON e.id = t."equipmentId"
       WHERE t."organizationId" = $1 ORDER BY t."createdAt" DESC LIMIT 300`, [session.organizationId])
    return NextResponse.json({ tests: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { sampleId, testCode, testName, testType, method, equipmentId, performedBy } = b || {}
    if (!sampleId || !testCode || !testName) return NextResponse.json({ error: 'sampleId, testCode, testName required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "res_test"
       (id, "organizationId", "sampleId", "testCode", "testName", "testType", method, "equipmentId",
        "performedBy", status, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'PENDING',NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, sampleId, testCode, testName, testType || 'ANALYTICAL',
       method || null, equipmentId || null, performedBy || null])
    return NextResponse.json({ test: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, status, performedBy } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = ['status = $1']
    const vals: any[] = [status]
    if (status === 'IN_PROGRESS') sets.push(`"startedAt" = NOW()`)
    if (status === 'COMPLETED') sets.push(`"completedAt" = NOW()`)
    if (performedBy) { vals.push(performedBy); sets.push(`"performedBy" = $${vals.length}`) }
    sets.push(`"updatedAt" = NOW()`)
    vals.push(id, session.organizationId)
    const r = await pool.query(
      `UPDATE "res_test" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ test: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}