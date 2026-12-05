export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const electionId = req.nextUrl.searchParams.get('electionId')
    if (!electionId) return NextResponse.json({ error: 'electionId required' }, { status: 400 })
    const el = await pool.query(`SELECT * FROM "VoteElection" WHERE id=$1 AND "organizationId"=$2`, [electionId, s.organizationId])
    if (el.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const results = await pool.query(
      `SELECT r.*, p.name AS "positionName", p."displayOrder", c.fullName AS "candidateName", c.code AS "candidateCode", c."partyName"
       FROM "VoteResult" r LEFT JOIN "VotePosition" p ON p.id=r."positionId" LEFT JOIN "VoteCandidate" c ON c.id=r."candidateId"
       WHERE r."electionId"=$1 ORDER BY p."displayOrder", r."voteCount" DESC`, [electionId])
    return NextResponse.json({ election: el.rows[0], results: results.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}