export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  classId: z.string().min(1),
  memberId: z.string().min(1),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const memberId = sp.get('memberId')
    const classId = sp.get('classId')
    const where = ['b."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`b.status = $${params.length}`) }
    if (memberId) { params.push(memberId); where.push(`b."memberId" = $${params.length}`) }
    if (classId) { params.push(classId); where.push(`b."classId" = $${params.length}`) }
    const r = await pool.query(
      `SELECT b.*, m.name AS "memberName", c.name AS "className", c."startAt" AS "classStartAt", c.category AS "classCategory"
       FROM "GymBooking" b LEFT JOIN "GymMember" m ON m.id=b."memberId" LEFT JOIN "GymClass" c ON c.id=b."classId"
       WHERE ${where.join(' AND ')} ORDER BY b."bookedAt" DESC LIMIT 300`, params)
    return NextResponse.json({ bookings: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = CreateSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    const d = parsed.data
    const c = await pool.query(`SELECT id, capacity, "bookedCount" FROM "GymClass" WHERE id=$1 AND "organizationId"=$2`, [d.classId, s.organizationId])
    if (c.rows.length === 0) return NextResponse.json({ error: 'Class not found' }, { status: 404 })
    const cls = c.rows[0]
    if (cls.bookedCount >= cls.capacity) return NextResponse.json({ error: 'Class is full' }, { status: 409 })
    const m = await pool.query(`SELECT id FROM "GymMember" WHERE id=$1 AND "organizationId"=$2`, [d.memberId, s.organizationId])
    if (m.rows.length === 0) return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    const existing = await pool.query(`SELECT id FROM "GymBooking" WHERE "classId"=$1 AND "memberId"=$2`, [d.classId, d.memberId])
    if (existing.rows.length > 0) return NextResponse.json({ error: 'Already booked' }, { status: 409 })

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const id = require('crypto').randomUUID()
      const r = await client.query(`INSERT INTO "GymBooking" (id,"organizationId","classId","memberId",status,"bookedAt") VALUES ($1,$2,$3,$4,'BOOKED',NOW()) RETURNING *`, [id, s.organizationId, d.classId, d.memberId])
      await client.query(`UPDATE "GymClass" SET "bookedCount"="bookedCount"+1,"updatedAt"=NOW() WHERE id=$1`, [d.classId])
      await client.query('COMMIT')
      try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'GymBooking', entityId: id }) } catch {}
      return NextResponse.json({ booking: r.rows[0] }, { status: 201 })
    } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}