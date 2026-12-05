export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  opensAt: z.string().datetime().optional(),
  closesAt: z.string().datetime().optional(),
  status: z.enum(['DRAFT','OPEN','CLOSED','TALLIED','PUBLISHED','CANCELLED']).optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const e = await pool.query(`SELECT * FROM "VoteElection" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (e.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const [positions, stats] = await Promise.all([
      pool.query(`SELECT p.*,
        (SELECT COUNT(*)::int FROM "VoteCandidate" c WHERE c."positionId"=p.id AND c.status='ACTIVE') AS "candidateCount",
        (SELECT COUNT(*)::int FROM "VoteCast" v WHERE v."positionId"=p.id) AS "votesCast"
       FROM "VotePosition" p WHERE p."electionId"=$1 ORDER BY p."displayOrder", p.name`, [params.id]),
      pool.query(`SELECT
        (SELECT COUNT(*)::int FROM "VoteVoter" WHERE "electionId"=$1) AS "totalVoters",
        (SELECT COUNT(*)::int FROM "VoteVoter" WHERE "electionId"=$1 AND "hasVoted"=TRUE) AS "voted",
        (SELECT COUNT(*)::int FROM "VoteCandidate" WHERE "electionId"=$1 AND status='ACTIVE') AS "activeCandidates"
       FROM (SELECT 1) x`, [params.id]),
    ])
    return NextResponse.json({ election: e.rows[0], positions: positions.rows, stats: stats.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = PatchSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    const d = parsed.data
    const sets: string[] = []; const vals: any[] = []
    for (const k of ['name','description','status'] as const) {
      if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (d.opensAt !== undefined) { vals.push(d.opensAt); sets.push(`"opensAt" = $${vals.length}::timestamp`) }
    if (d.closesAt !== undefined) { vals.push(d.closesAt); sets.push(`"closesAt" = $${vals.length}::timestamp`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "VoteElection" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (d.status) {
      const action = d.status === 'OPEN' ? 'ELECTION_OPENED' : d.status === 'CLOSED' ? 'ELECTION_CLOSED' : d.status === 'TALLIED' ? 'TALLIED' : d.status === 'PUBLISHED' ? 'RESULT_PUBLISHED' : null
      if (action) await pool.query(`INSERT INTO "VoteAuditLog" (id,"organizationId","electionId",action,actor,"createdAt") VALUES ($1,$2,$3,$4,$5,NOW())`, [require('crypto').randomUUID(), s.organizationId, params.id, action, s.userId || null])
    }
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'VoteElection', entityId: params.id }) } catch {}
    return NextResponse.json({ election: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}