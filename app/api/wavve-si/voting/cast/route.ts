export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import crypto from 'crypto'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CastSchema = z.object({
  voterId: z.string().min(1),
  ballotId: z.string().min(1),
  candidateId: z.string().min(1),
})

export async function POST(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  const parsed = CastSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
  const d = parsed.data
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const voter = await client.query(`SELECT * FROM "VoteVoter" WHERE id=$1 AND "organizationId"=$2 FOR UPDATE`, [d.voterId, s.organizationId])
    if (voter.rows.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Voter not found' }, { status: 404 }) }
    if (voter.rows[0].hasVoted) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Voter has already voted' }, { status: 409 }) }
    if (voter.rows[0].status === 'DISQUALIFIED') { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Voter is disqualified' }, { status: 400 }) }
    const ballot = await client.query(`SELECT * FROM "VoteBallot" WHERE id=$1 AND "electionId"=$2 AND "organizationId"=$3 FOR UPDATE`, [d.ballotId, voter.rows[0].electionId, s.organizationId])
    if (ballot.rows.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Ballot not found for this election' }, { status: 404 }) }
    if (ballot.rows[0].used) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Ballot already used' }, { status: 409 }) }
    const candidate = await client.query(`SELECT id FROM "VoteCandidate" WHERE id=$1 AND "positionId"=$2 AND "electionId"=$3 AND "organizationId"=$4 AND status='ACTIVE'`, [d.candidateId, ballot.rows[0].positionId, voter.rows[0].electionId, s.organizationId])
    if (candidate.rows.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Candidate not valid for this position' }, { status: 400 }) }
    const castId = crypto.randomUUID()
    const castHash = crypto.createHash('sha256').update(ballot.rows[0].ballotHash + ':' + d.candidateId).digest('hex')
    await client.query(
      `INSERT INTO "VoteCast" (id,"organizationId","electionId","positionId","ballotId","candidateId","castHash","castAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,NOW())`,
      [castId, s.organizationId, voter.rows[0].electionId, ballot.rows[0].positionId, d.ballotId, d.candidateId, castHash]
    )
    await client.query(`UPDATE "VoteBallot" SET used=TRUE WHERE id=$1`, [d.ballotId])
    await client.query(`UPDATE "VoteVoter" SET "hasVoted"=TRUE, "votedAt"=NOW(), status='VOTED', "updatedAt"=NOW() WHERE id=$1`, [d.voterId])
    await client.query(`INSERT INTO "VoteAuditLog" (id,"organizationId","electionId",action,"entityType","entityId",actor,"createdAt") VALUES ($1,$2,$3,'BALLOT_CAST','VoteCast',$4,$5,NOW())`, [crypto.randomUUID(), s.organizationId, voter.rows[0].electionId, castId, s.userId || null])
    await client.query('COMMIT')
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'VoteCast', entityId: castId }) } catch {}
    return NextResponse.json({ ok: true, castHash }, { status: 201 })
  } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
}