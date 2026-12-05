export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const TallySchema = z.object({ electionId: z.string().min(1) })

export async function POST(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  const parsed = TallySchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'electionId required' }, { status: 400 })
  const { electionId } = parsed.data
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const el = await client.query(`SELECT id FROM "VoteElection" WHERE id=$1 AND "organizationId"=$2`, [electionId, s.organizationId])
    if (el.rows.length === 0) { await client.query('ROLLBACK'); return NextResponse.json({ error: 'Election not found' }, { status: 404 }) }
    // Compute per candidate
    const counts = await client.query(
      `SELECT p.id AS "positionId", c.id AS "candidateId", COUNT(v.id)::int AS "voteCount"
       FROM "VotePosition" p
       LEFT JOIN "VoteCandidate" c ON c."positionId"=p.id AND c.status='ACTIVE'
       LEFT JOIN "VoteCast" v ON v."candidateId"=c.id
       WHERE p."electionId"=$1
       GROUP BY p.id, c.id`, [electionId])
    // Delete existing results for this election, insert fresh
    await client.query(`DELETE FROM "VoteResult" WHERE "electionId"=$1`, [electionId])
    for (const row of counts.rows) {
      if (!row.candidateId) continue
      await client.query(
        `INSERT INTO "VoteResult" (id,"organizationId","electionId","positionId","candidateId","voteCount","isWinner","talliedAt","updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,FALSE,NOW(),NOW())`,
        [require('crypto').randomUUID(), s.organizationId, electionId, row.positionId, row.candidateId, row.voteCount]
      )
    }
    // Mark winners per position (top N by seatsAvailable)
    const positions = await client.query(`SELECT id, "seatsAvailable" FROM "VotePosition" WHERE "electionId"=$1`, [electionId])
    for (const pos of positions.rows) {
      const winners = await client.query(
        `SELECT id FROM "VoteResult" WHERE "electionId"=$1 AND "positionId"=$2 ORDER BY "voteCount" DESC LIMIT $3`,
        [electionId, pos.id, pos.seatsAvailable]
      )
      for (const w of winners.rows) {
        await client.query(`UPDATE "VoteResult" SET "isWinner"=TRUE WHERE id=$1`, [w.id])
      }
    }
    await client.query(`UPDATE "VoteElection" SET status='TALLIED', "updatedAt"=NOW() WHERE id=$1`, [electionId])
    await client.query(`INSERT INTO "VoteAuditLog" (id,"organizationId","electionId",action,actor,"createdAt") VALUES ($1,$2,$3,'TALLIED',$4,NOW())`, [require('crypto').randomUUID(), s.organizationId, electionId, s.userId || null])
    await client.query('COMMIT')
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'VoteResult', entityId: electionId }) } catch {}
    const results = await pool.query(`SELECT r.*, p.name AS "positionName", c.fullName AS "candidateName" FROM "VoteResult" r LEFT JOIN "VotePosition" p ON p.id=r."positionId" LEFT JOIN "VoteCandidate" c ON c.id=r."candidateId" WHERE r."electionId"=$1 ORDER BY p."displayOrder", r."voteCount" DESC`, [electionId])
    return NextResponse.json({ results: results.rows })
  } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
}