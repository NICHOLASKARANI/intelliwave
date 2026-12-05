export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const org = s.organizationId
    const [elections, active, voters, voted, candidates, casts] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS total FROM "VoteElection" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "VoteElection" WHERE "organizationId"=$1 AND status='OPEN'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "VoteVoter" WHERE "organizationId"=$1`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "VoteVoter" WHERE "organizationId"=$1 AND "hasVoted"=TRUE`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "VoteCandidate" WHERE "organizationId"=$1 AND status='ACTIVE'`, [org]),
      pool.query(`SELECT COUNT(*)::int AS total FROM "VoteCast" WHERE "organizationId"=$1`, [org]),
    ])
    return NextResponse.json({
      electionsTotal: elections.rows[0].total,
      electionsOpen: active.rows[0].total,
      votersTotal: voters.rows[0].total,
      votersVoted: voted.rows[0].total,
      candidatesTotal: candidates.rows[0].total,
      votesCast: casts.rows[0].total,
    })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}