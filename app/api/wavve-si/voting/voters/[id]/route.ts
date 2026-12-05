export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  status: z.enum(['REGISTERED','VERIFIED','VOTED','DISQUALIFIED']).optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = PatchSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    const d = parsed.data
    if (!d.status) return NextResponse.json({ error: 'status required' }, { status: 400 })
    const r = await pool.query(`UPDATE "VoteVoter" SET status=$1, "updatedAt"=NOW() WHERE id=$2 AND "organizationId"=$3 RETURNING *`, [d.status, params.id, s.organizationId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (d.status === 'VERIFIED') {
      await pool.query(`INSERT INTO "VoteAuditLog" (id,"organizationId","electionId",action,"entityType","entityId",actor,"createdAt") VALUES ($1,$2,$3,'VOTER_VERIFIED','VoteVoter',$4,$5,NOW())`, [require('crypto').randomUUID(), s.organizationId, r.rows[0].electionId, params.id, s.userId || null])
    }
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'VoteVoter', entityId: params.id }) } catch {}
    return NextResponse.json({ voter: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const v = await pool.query(`SELECT "hasVoted" FROM "VoteVoter" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (v.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (v.rows[0].hasVoted) return NextResponse.json({ error: 'Cannot delete: voter has already voted' }, { status: 409 })
    await pool.query(`DELETE FROM "VoteVoter" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'VoteVoter', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}