export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const VALID = ['SCHEDULED','CHECKED_IN','COMPLETED','CANCELLED','NO_SHOW']

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT a.*, p."fullName" AS "patientName", p."patientNumber", p.phone AS "patientPhone"
       FROM "Appointment" a
       LEFT JOIN "Patient" p ON p.id = a."patientId"
       WHERE a.id = $1 AND a."organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ appointment: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { status, notes, doctorName, department, scheduledAt } = body || {}
    if (status && !VALID.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })

    const sets: string[] = []; const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (doctorName !== undefined) { vals.push(doctorName); sets.push(`"doctorName" = $${vals.length}`) }
    if (department !== undefined) { vals.push(department); sets.push(`department = $${vals.length}`) }
    if (scheduledAt !== undefined) { vals.push(scheduledAt); sets.push(`"scheduledAt" = $${vals.length}::timestamp`) }

    if (status === 'CHECKED_IN') sets.push(`"checkedInAt" = NOW()`)
    if (status === 'COMPLETED') sets.push(`"completedAt" = NOW()`)
    if (status === 'CANCELLED') sets.push(`"cancelledAt" = NOW()`)

    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)

    const res = await pool.query(
      `UPDATE "Appointment" SET ${sets.join(', ')}
       WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ appointment: res.rows[0] })
  } catch (error: any) {
    console.error('[appt PATCH]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}