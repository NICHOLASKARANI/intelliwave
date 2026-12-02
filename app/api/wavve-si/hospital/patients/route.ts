export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const q = sp.get('q')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))

    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`("fullName" ILIKE $${params.length} OR "patientNumber" ILIKE $${params.length})`) }

    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM "Patient" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rowsRes = await pool.query(
      `SELECT * FROM "Patient" WHERE ${where.join(' AND ')}
       ORDER BY "createdAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)

    return NextResponse.json({ patients: rowsRes.rows, total: countRes.rows[0].total })
  } catch (error: any) {
    console.error('[patient GET]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { fullName, gender, dateOfBirth, phone, email, nationalId, address, bloodGroup, allergies, chronicConditions, emergencyContactName, emergencyContactPhone, notes } = body || {}
    if (!fullName) return NextResponse.json({ error: 'fullName required' }, { status: 400 })

    const today = new Date()
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "Patient" WHERE "organizationId" = $1 AND "patientNumber" LIKE $2`,
      [session.organizationId, `PT-${dateStr}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const patientNumber = `PT-${dateStr}-${seq}`

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "Patient"
       (id, "organizationId", "patientNumber", "fullName", gender, "dateOfBirth", phone, email, "nationalId", address,
        "bloodGroup", allergies, "chronicConditions", "emergencyContactName", "emergencyContactPhone", status, notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6::timestamp,$7,$8,$9,$10,$11,$12,$13,$14,$15,'ACTIVE',$16,$17,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, patientNumber, fullName, gender || null, dateOfBirth || null, phone || null, email || null,
       nationalId || null, address || null, bloodGroup || null, allergies || null, chronicConditions || null,
       emergencyContactName || null, emergencyContactPhone || null, notes || null, session.userId])
    return NextResponse.json({ patient: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[patient POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}