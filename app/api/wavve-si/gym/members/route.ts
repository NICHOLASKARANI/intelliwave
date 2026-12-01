export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().email().optional().nullable().or(z.literal('').transform(() => null)),
  phone: z.string().max(30).optional().nullable(),
  gender: z.enum(['MALE','FEMALE','OTHER']).optional().nullable(),
  dateOfBirth: z.string().datetime().optional().nullable(),
  emergencyContact: z.string().max(200).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const q = sp.get('q')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR phone ILIKE $${params.length} OR email ILIKE $${params.length})`) }
    const r = await pool.query(
      `SELECT m.*,
        (SELECT COUNT(*)::int FROM "GymMembership" gm WHERE gm."memberId"=m.id AND gm.status='ACTIVE') AS "activeMemberships",
        (SELECT MAX("checkInAt") FROM "GymAttendance" ga WHERE ga."memberId"=m.id) AS "lastVisit"
       FROM "GymMember" m WHERE ${where.map(w => 'm.' + w.replace(/^"/, '"')).join(' AND ')} ORDER BY m."createdAt" DESC LIMIT 300`, params)
    return NextResponse.json({ members: r.rows })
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
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "GymMember" (id,"organizationId",name,email,phone,gender,"dateOfBirth","emergencyContact",notes,status,"joinedAt","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7::timestamp,$8,$9,'ACTIVE',NOW(),NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.name, d.email || null, d.phone || null, d.gender || null, d.dateOfBirth || null, d.emergencyContact || null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'GymMember', entityId: id }) } catch {}
    return NextResponse.json({ member: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}