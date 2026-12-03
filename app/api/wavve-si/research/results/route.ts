export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const testId = req.nextUrl.searchParams.get('testId') || ''
    const where = ['r."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (testId) { params.push(testId); where.push(`r."testId" = $${params.length}`) }
    const res = await pool.query(
      `SELECT r.*, t."testName", t."testCode" FROM "res_result" r
       JOIN "res_test" t ON t.id = r."testId"
       WHERE ${where.join(' AND ')} ORDER BY r."observedAt" DESC LIMIT 500`, params)
    return NextResponse.json({ results: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { testId, parameterName, value, unit, referenceRange, flag, observedBy, notes } = b || {}
    if (!testId || !parameterName || value == null) return NextResponse.json({ error: 'testId, parameterName, value required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "res_result"
       (id, "organizationId", "testId", "parameterName", value, unit, "referenceRange", flag,
        "observedBy", notes, "observedAt", "createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, testId, parameterName, String(value), unit || null,
       referenceRange || null, flag || null, observedBy || null, notes || null])
    return NextResponse.json({ result: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}