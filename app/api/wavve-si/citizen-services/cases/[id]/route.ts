export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const VALID_STATUSES = ['PENDING','IN_REVIEW','APPROVED','REJECTED','RESOLVED','CLOSED','CANCELLED']

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "SvcCase" WHERE id = $1 AND "organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const updatesRes = await pool.query(
      `SELECT * FROM "SvcCaseUpdate" WHERE "caseId" = $1 ORDER BY "createdAt" DESC`, [params.id])
    return NextResponse.json({ case: res.rows[0], updates: updatesRes.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { status, priority, assignedTo, assignedToName, resolutionNotes, notes, addUpdate } = body || {}
    if (status && !VALID_STATUSES.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })

    const sets: string[] = []; const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (priority) { vals.push(priority); sets.push(`priority = $${vals.length}`) }
    if (assignedTo !== undefined) { vals.push(assignedTo); sets.push(`"assignedTo" = $${vals.length}`) }
    if (assignedToName !== undefined) { vals.push(assignedToName); sets.push(`"assignedToName" = $${vals.length}`) }
    if (resolutionNotes !== undefined) { vals.push(resolutionNotes); sets.push(`"resolutionNotes" = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (status === 'RESOLVED') sets.push(`"resolvedAt" = NOW()`)
    if (status === 'CLOSED') sets.push(`"closedAt" = NOW()`)
    if (sets.length === 0 && !addUpdate) return NextResponse.json({ error: 'No fields' }, { status: 400 })

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      let updated = null
      if (sets.length > 0) {
        sets.push(`"updatedAt" = NOW()`)
        vals.push(params.id); vals.push(session.organizationId)
        const res = await client.query(
          `UPDATE "SvcCase" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
        if (res.rows.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Not found' }, { status: 404 }) }
        updated = res.rows[0]
      }

      if (addUpdate && typeof addUpdate === 'string' && addUpdate.trim()) {
        await client.query(
          `INSERT INTO "SvcCaseUpdate" (id, "organizationId", "caseId", "updateType", content, "createdBy", "createdAt")
           VALUES ($1,$2,$3,'NOTE',$4,$5,NOW())`,
          [require('crypto').randomUUID(), session.organizationId, params.id, addUpdate.trim(), session.userId])
      }

      await client.query('COMMIT')
      if (!updated) {
        const r = await pool.query(`SELECT * FROM "SvcCase" WHERE id = $1`, [params.id])
        updated = r.rows[0]
      }
      return NextResponse.json({ case: updated })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (error: any) {
    console.error('[case PATCH]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}