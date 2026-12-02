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
    const patientId = sp.get('patientId')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))

    const where = ['a."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`a.status = $${params.length}`) }
    if (patientId) { params.push(patientId); where.push(`a."patientId" = $${params.length}`) }

    const res = await pool.query(
      `SELECT a.*, p."fullName" AS "patientName", p."patientNumber"
       FROM "Appointment" a
       LEFT JOIN "Patient" p ON p.id = a."patientId"
       WHERE ${where.join(' AND ')}
       ORDER BY a."scheduledAt" DESC LIMIT $${params.length + 1}`, [...params, limit])
    return NextResponse.json({ appointments: res.rows })
  } catch (error: any) {
    console.error('[appt GET]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { patientId, doctorName, department, scheduledAt, durationMins, reason, notes } = body || {}
    if (!patientId || !scheduledAt) return NextResponse.json({ error: 'patientId and scheduledAt required' }, { status: 400 })

    const today = new Date()
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "Appointment" WHERE "organizationId" = $1 AND "appointmentNumber" LIKE $2`,
      [session.organizationId, `APT-${dateStr}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const appointmentNumber = `APT-${dateStr}-${seq}`

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "Appointment"
       (id, "organizationId", "appointmentNumber", "patientId", "doctorName", department, "scheduledAt", "durationMins", reason, status, notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7::timestamp,$8,$9,'SCHEDULED',$10,$11,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, appointmentNumber, patientId, doctorName || null, department || null,
       scheduledAt, durationMins || 30, reason || null, notes || null, session.userId])
    return NextResponse.json({ appointment: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[appt POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}