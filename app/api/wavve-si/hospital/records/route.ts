export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const patientId = req.nextUrl.searchParams.get('patientId')
    const where = ['m."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (patientId) { params.push(patientId); where.push(`m."patientId" = $${params.length}`) }

    const res = await pool.query(
      `SELECT m.*, p."fullName" AS "patientName", p."patientNumber"
       FROM "MedicalRecord" m
       LEFT JOIN "Patient" p ON p.id = m."patientId"
       WHERE ${where.join(' AND ')}
       ORDER BY m."visitDate" DESC LIMIT 100`, params)
    return NextResponse.json({ records: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { patientId, visitDate, chiefComplaint, diagnosis, treatment, prescription, doctorName, vitalsBp, vitalsTemp, vitalsPulse, vitalsWeight, notes } = body || {}
    if (!patientId) return NextResponse.json({ error: 'patientId required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "MedicalRecord"
       (id, "organizationId", "patientId", "visitDate", "chiefComplaint", diagnosis, treatment, prescription,
        "doctorName", "vitalsBp", "vitalsTemp", "vitalsPulse", "vitalsWeight", notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4::timestamp,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, patientId, visitDate || new Date().toISOString(),
       chiefComplaint || null, diagnosis || null, treatment || null, prescription || null,
       doctorName || null, vitalsBp || null, vitalsTemp || null, vitalsPulse || null, vitalsWeight || null,
       notes || null, session.userId])
    return NextResponse.json({ record: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[record POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}