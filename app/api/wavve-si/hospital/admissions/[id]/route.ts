export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT a.*, p."fullName" AS "patientName", p."patientNumber", w."wardName"
       FROM "Admission" a
       LEFT JOIN "Patient" p ON p.id = a."patientId"
       LEFT JOIN "Ward" w ON w.id = a."wardId"
       WHERE a.id = $1 AND a."organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ admission: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { status, dischargeSummary, notes } = body || {}
    if (status && !['ADMITTED','DISCHARGED','TRANSFERRED'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const sets: string[] = []; const vals: any[] = []
      if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
      if (dischargeSummary !== undefined) { vals.push(dischargeSummary); sets.push(`"dischargeSummary" = $${vals.length}`) }
      if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
      if (status === 'DISCHARGED') sets.push(`"dischargedAt" = NOW()`)
      if (sets.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'No fields' }, { status: 400 }) }
      sets.push(`"updatedAt" = NOW()`)
      vals.push(params.id); vals.push(session.organizationId)

      const res = await client.query(
        `UPDATE "Admission" SET ${sets.join(', ')}
         WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)

      if (res.rows.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Not found' }, { status: 404 }) }

      // Free bed on discharge
      if (status === 'DISCHARGED' && res.rows[0].bedId) {
        await client.query(
          `UPDATE "Bed" SET status = 'AVAILABLE', "currentPatientId" = NULL, "updatedAt" = NOW() WHERE id = $1 AND "organizationId" = $2`,
          [res.rows[0].bedId, session.organizationId])
      }
      await client.query('COMMIT')
      return NextResponse.json({ admission: res.rows[0] })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (error: any) {
    console.error('[adm PATCH]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}