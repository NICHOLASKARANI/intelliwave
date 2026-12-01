export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  memberId: z.string().min(1),
  planId: z.string().min(1),
  paymentStatus: z.enum(['PENDING','PAID','REFUNDED']).default('PENDING'),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const memberId = sp.get('memberId')
    const where = ['gm."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`gm.status = $${params.length}`) }
    if (memberId) { params.push(memberId); where.push(`gm."memberId" = $${params.length}`) }
    const r = await pool.query(
      `SELECT gm.*, m.name AS "memberName", m.phone AS "memberPhone", p.name AS "planName"
       FROM "GymMembership" gm
       LEFT JOIN "GymMember" m ON m.id=gm."memberId"
       LEFT JOIN "GymPlan" p ON p.id=gm."planId"
       WHERE ${where.join(' AND ')} ORDER BY gm."startAt" DESC LIMIT 300`, params)
    return NextResponse.json({ memberships: r.rows })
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
    const p = await pool.query(`SELECT id, "durationDays", "priceKes", "classCredits" FROM "GymPlan" WHERE id=$1 AND "organizationId"=$2`, [d.planId, s.organizationId])
    if (p.rows.length === 0) return NextResponse.json({ error: 'Plan not found' }, { status: 404 })
    const plan = p.rows[0]
    const start = new Date()
    const end = new Date(start.getTime() + Number(plan.durationDays) * 86400000)
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "GymMembership" (id,"organizationId","memberId","planId","startAt","endAt",status,"creditsRemaining","priceKes","paymentStatus",notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5::timestamp,$6::timestamp,'ACTIVE',$7,$8,$9,$10,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.memberId, d.planId, start.toISOString(), end.toISOString(), Number(plan.classCredits), plan.priceKes, d.paymentStatus, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'GymMembership', entityId: id }) } catch {}
    return NextResponse.json({ membership: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}