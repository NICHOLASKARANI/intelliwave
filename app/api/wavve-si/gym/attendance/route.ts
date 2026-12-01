export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  memberId: z.string().min(1),
  method: z.enum(['MANUAL','QR','CARD','FINGERPRINT']).default('MANUAL'),
  notes: z.string().max(500).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const from = sp.get('from')
    const to = sp.get('to')
    const where = ['a."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (from) { params.push(from); where.push(`a."checkInAt" >= $${params.length}::timestamp`) }
    if (to) { params.push(to); where.push(`a."checkInAt" <= $${params.length}::timestamp`) }
    const r = await pool.query(
      `SELECT a.*, m.name AS "memberName", m.phone AS "memberPhone"
       FROM "GymAttendance" a LEFT JOIN "GymMember" m ON m.id=a."memberId"
       WHERE ${where.join(' AND ')} ORDER BY a."checkInAt" DESC LIMIT 300`, params)
    return NextResponse.json({ attendance: r.rows })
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
    const m = await pool.query(`SELECT id FROM "GymMember" WHERE id=$1 AND "organizationId"=$2`, [d.memberId, s.organizationId])
    if (m.rows.length === 0) return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "GymAttendance" (id,"organizationId","memberId","checkInAt",method,notes)
       VALUES ($1,$2,$3,NOW(),$4,$5) RETURNING *`,
      [id, s.organizationId, d.memberId, d.method, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'GymAttendance', entityId: id }) } catch {}
    return NextResponse.json({ attendance: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}