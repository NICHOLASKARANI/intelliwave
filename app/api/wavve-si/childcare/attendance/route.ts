export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const date = req.nextUrl.searchParams.get('date') || new Date().toISOString().slice(0, 10)
    // Left-join all active children against today's attendance record
    const res = await pool.query(
      `SELECT c.id AS "childId", c."firstName", c."lastName", c."roomClass",
              a.id AS "attendanceId", a."checkInAt", a."checkOutAt", a.status, a.notes
       FROM "ccare_child" c
       LEFT JOIN "ccare_child_attendance" a
         ON a."childId" = c.id AND a."date" = $2::date
       WHERE c."organizationId" = $1 AND c.status = 'ACTIVE'
       ORDER BY c."firstName", c."lastName"`,
      [session.organizationId, date])
    const present = res.rows.filter((r: any) => r["checkInAt"] && !r["checkOutAt"]).length
    const checkedOut = res.rows.filter((r: any) => r["checkOutAt"]).length
    const absent = res.rows.filter((r: any) => !r["checkInAt"]).length
    return NextResponse.json({ date, rows: res.rows, summary: { total: res.rows.length, present, checkedOut, absent } })
  } catch (e: any) {
    console.error('[attendance GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { childId, action, notes } = b || {}
    if (!childId || !['CHECK_IN','CHECK_OUT'].includes(action)) {
      return NextResponse.json({ error: 'childId and action (CHECK_IN|CHECK_OUT) required' }, { status: 400 })
    }
    const dateStr = new Date().toISOString().slice(0, 10)
    const existing = await pool.query(
      `SELECT id FROM "ccare_child_attendance" WHERE "childId" = $1 AND date = $2::date`,
      [childId, dateStr])
    if (action === 'CHECK_IN') {
      if (existing.rows.length) {
        await pool.query(`UPDATE "ccare_child_attendance" SET "checkInAt" = NOW(), status = 'PRESENT', "updatedAt" = NOW() WHERE id = $1`, [existing.rows[0].id])
      } else {
        await pool.query(
          `INSERT INTO "ccare_child_attendance"
           (id, "organizationId", "childId", date, "checkInAt", "checkInBy", status, notes, "createdAt", "updatedAt")
           VALUES ($1,$2,$3,$4::date,NOW(),$5,'PRESENT',$6,NOW(),NOW())`,
          [require('crypto').randomUUID(), session.organizationId, childId, dateStr, session.userId, notes || null])
      }
    } else {
      if (!existing.rows.length) return NextResponse.json({ error: 'No check-in on record for today' }, { status: 400 })
      await pool.query(
        `UPDATE "ccare_child_attendance" SET "checkOutAt" = NOW(), status = 'CHECKED_OUT', "checkOutBy" = $1, "updatedAt" = NOW() WHERE id = $2`,
        [session.userId, existing.rows[0].id])
    }
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('[attendance POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}