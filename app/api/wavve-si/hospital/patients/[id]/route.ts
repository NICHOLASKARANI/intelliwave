export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const pRes = await pool.query(
      `SELECT * FROM "Patient" WHERE id = $1 AND "organizationId" = $2`,
      [params.id, session.organizationId])
    if (pRes.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // Fetch related records
    const [mrRes, apptRes, labRes, admRes] = await Promise.all([
      pool.query(`SELECT * FROM "MedicalRecord" WHERE "patientId" = $1 ORDER BY "visitDate" DESC LIMIT 50`, [params.id]),
      pool.query(`SELECT * FROM "Appointment" WHERE "patientId" = $1 ORDER BY "scheduledAt" DESC LIMIT 50`, [params.id]),
      pool.query(`SELECT * FROM "LabOrder" WHERE "patientId" = $1 ORDER BY "orderedAt" DESC LIMIT 50`, [params.id]),
      pool.query(`SELECT * FROM "Admission" WHERE "patientId" = $1 ORDER BY "admittedAt" DESC LIMIT 50`, [params.id]),
    ])

    return NextResponse.json({
      patient: pRes.rows[0],
      medicalRecords: mrRes.rows,
      appointments: apptRes.rows,
      labOrders: labRes.rows,
      admissions: admRes.rows,
    })
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const allowed = ['fullName','gender','dateOfBirth','phone','email','nationalId','address','bloodGroup','allergies','chronicConditions','emergencyContactName','emergencyContactPhone','status','notes']
    const sets: string[] = []; const vals: any[] = []
    for (const k of allowed) {
      if (body[k] !== undefined) {
        const col = k === 'dateOfBirth' ? `"${k}" = $${vals.length + 1}::timestamp` : `"${k}" = $${vals.length + 1}`
        vals.push(body[k]); sets.push(col)
      }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)
    const res = await pool.query(
      `UPDATE "Patient" SET ${sets.join(', ')}
       WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ patient: res.rows[0] })
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}