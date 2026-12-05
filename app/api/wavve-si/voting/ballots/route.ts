export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import crypto from 'crypto'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const IssueSchema = z.object({
  electionId: z.string().min(1),
  positionId: z.string().min(1),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const electionId = sp.get('electionId')
    const used = sp.get('used')
    const where = ['b."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (electionId) { params.push(electionId); where.push(`b."electionId" = $${params.length}`) }
    if (used === 'true' || used === 'false') { params.push(used === 'true'); where.push(`b.used = $${params.length}`) }
    const r = await pool.query(
      `SELECT b.*, p.name AS "positionName" FROM "VoteBallot" b LEFT JOIN "VotePosition" p ON p.id=b."positionId"
       WHERE ${where.join(' AND ')} ORDER BY b."issuedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ ballots: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = IssueSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    const d = parsed.data
    const pos = await pool.query(`SELECT id FROM "VotePosition" WHERE id=$1 AND "electionId"=$2 AND "organizationId"=$3`, [d.positionId, d.electionId, s.organizationId])
    if (pos.rows.length === 0) return NextResponse.json({ error: 'Position not found for election' }, { status: 404 })
    const id = crypto.randomUUID()
    const ballotHash = crypto.randomBytes(16).toString('hex')
    const r = await pool.query(
      `INSERT INTO "VoteBallot" (id,"organizationId","electionId","positionId","ballotHash","issuedAt",used) VALUES ($1,$2,$3,$4,$5,NOW(),FALSE) RETURNING *`,
      [id, s.organizationId, d.electionId, d.positionId, ballotHash]
    )
    await pool.query(`INSERT INTO "VoteAuditLog" (id,"organizationId","electionId",action,"entityType","entityId",actor,"createdAt") VALUES ($1,$2,$3,'BALLOT_ISSUED','VoteBallot',$4,$5,NOW())`, [require('crypto').randomUUID(), s.organizationId, d.electionId, id, s.userId || null])
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'VoteBallot', entityId: id }) } catch {}
    return NextResponse.json({ ballot: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}