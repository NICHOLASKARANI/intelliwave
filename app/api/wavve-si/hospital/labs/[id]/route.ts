export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const VALID = ['PENDING','SAMPLE_COLLECTED','IN_PROGRESS','COMPLETED','CANCELLED']

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT l.*, p."fullName" AS "patientName", p."patientNumber"
       FROM "LabOrder" l LEFT JOIN "Patient" p ON p.id = l."patientId"
       WHERE l.id = $1 AND l."organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const resultsRes = await pool.query(
      `SELECT * FROM "LabResult" WHERE "labOrderId" = $1 ORDER BY "createdAt" ASC`, [params.id])
    return NextResponse.json({ labOrder: res.rows[0], results: resultsRes.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { status, notes } = body || {}
    if (status && !VALID.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })

    const sets: string[] = []; const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (status === 'SAMPLE_COLLECTED') sets.push(`"sampleCollectedAt" = NOW()`)
    if (status === 'COMPLETED') sets.push(`"completedAt" = NOW()`)
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)
    const res = await pool.query(
      `UPDATE "LabOrder" SET ${sets.join(', ')}
       WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ labOrder: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { parameterName, value, unit, referenceRange, flag, notes } = body || {}
    if (!parameterName || !value) return NextResponse.json({ error: 'parameterName and value required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "LabResult" (id, "organizationId", "labOrderId", "parameterName", value, unit, "referenceRange", flag, notes, "createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW()) RETURNING *`,
      [id, session.organizationId, params.id, parameterName, value, unit || null, referenceRange || null, flag || null, notes || null])
    return NextResponse.json({ result: res.rows[0] }, { status: 201 })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}