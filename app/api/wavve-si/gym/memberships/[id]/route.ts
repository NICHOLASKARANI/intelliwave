export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  status: z.enum(['ACTIVE','EXPIRED','CANCELLED','FROZEN','PENDING']).optional(),
  paymentStatus: z.enum(['PENDING','PAID','REFUNDED']).optional(),
  creditsDelta: z.number().int().optional(),
  notes: z.string().max(1000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`SELECT gm.*, m.name AS "memberName", p.name AS "planName" FROM "GymMembership" gm LEFT JOIN "GymMember" m ON m.id=gm."memberId" LEFT JOIN "GymPlan" p ON p.id=gm."planId" WHERE gm.id=$1 AND gm."organizationId"=$2`, [params.id, s.organizationId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ membership: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = PatchSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    const d = parsed.data
    const sets: string[] = []
    const vals: any[] = []
    if (d.status !== undefined) { vals.push(d.status); sets.push(`status = $${vals.length}`) }
    if (d.paymentStatus !== undefined) { vals.push(d.paymentStatus); sets.push(`"paymentStatus" = $${vals.length}`) }
    if (d.notes !== undefined) { vals.push(d.notes); sets.push(`notes = $${vals.length}`) }
    if (d.creditsDelta !== undefined) { vals.push(d.creditsDelta); sets.push(`"creditsRemaining" = GREATEST(0, "creditsRemaining" + $${vals.length})`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "GymMembership" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'GymMembership', entityId: params.id }) } catch {}
    return NextResponse.json({ membership: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}