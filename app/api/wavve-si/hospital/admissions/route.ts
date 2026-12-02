export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['a."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`a.status = $${params.length}`) }

    const res = await pool.query(
      `SELECT a.*, p."fullName" AS "patientName", p."patientNumber", w."wardName"
       FROM "Admission" a
       LEFT JOIN "Patient" p ON p.id = a."patientId"
       LEFT JOIN "Ward" w ON w.id = a."wardId"
       WHERE ${where.join(' AND ')}
       ORDER BY a."admittedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ admissions: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { patientId, wardId, bedId, attendingDoctorName, reason, diagnosis, notes } = body || {}
    if (!patientId) return NextResponse.json({ error: 'patientId required' }, { status: 400 })

    const today = new Date()
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "Admission" WHERE "organizationId" = $1 AND "admissionNumber" LIKE $2`,
      [session.organizationId, `ADM-${dateStr}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const admissionNumber = `ADM-${dateStr}-${seq}`

    const id = require('crypto').randomUUID()

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const res = await client.query(
        `INSERT INTO "Admission"
         (id, "organizationId", "admissionNumber", "patientId", "wardId", "bedId",
          "attendingDoctorName", reason, diagnosis, status, notes, "createdBy", "admittedAt", "createdAt", "updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'ADMITTED',$10,$11,NOW(),NOW(),NOW()) RETURNING *`,
        [id, session.organizationId, admissionNumber, patientId, wardId || null, bedId || null,
         attendingDoctorName || null, reason || null, diagnosis || null, notes || null, session.userId])

      if (bedId) {
        await client.query(
          `UPDATE "Bed" SET status = 'OCCUPIED', "currentPatientId" = $1, "updatedAt" = NOW() WHERE id = $2 AND "organizationId" = $3`,
          [patientId, bedId, session.organizationId])
      }
      await client.query('COMMIT')
      return NextResponse.json({ admission: res.rows[0] }, { status: 201 })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (error: any) {
    console.error('[adm POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}