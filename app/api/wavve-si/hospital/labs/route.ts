export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['l."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`l.status = $${params.length}`) }

    const res = await pool.query(
      `SELECT l.*, p."fullName" AS "patientName", p."patientNumber",
              (SELECT COUNT(*) FROM "LabResult" r WHERE r."labOrderId" = l.id)::int AS "resultCount"
       FROM "LabOrder" l
       LEFT JOIN "Patient" p ON p.id = l."patientId"
       WHERE ${where.join(' AND ')}
       ORDER BY l."orderedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ labOrders: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { patientId, doctorName, testName, testType, priority, notes } = body || {}
    if (!patientId || !testName) return NextResponse.json({ error: 'patientId and testName required' }, { status: 400 })

    const today = new Date()
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "LabOrder" WHERE "organizationId" = $1 AND "orderNumber" LIKE $2`,
      [session.organizationId, `LAB-${dateStr}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const orderNumber = `LAB-${dateStr}-${seq}`

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "LabOrder"
       (id, "organizationId", "orderNumber", "patientId", "doctorName", "testName", "testType", priority, status, notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'PENDING',$9,$10,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, orderNumber, patientId, doctorName || null, testName, testType || null,
       priority || 'NORMAL', notes || null, session.userId])
    return NextResponse.json({ labOrder: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[lab POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}