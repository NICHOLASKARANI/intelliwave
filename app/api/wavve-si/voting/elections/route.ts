export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  code: z.string().trim().min(1).max(40),
  kind: z.enum(['GENERAL','PRIMARY','BY_ELECTION','AGM','REFERENDUM']).default('GENERAL'),
  description: z.string().max(2000).optional().nullable(),
  opensAt: z.string().datetime(),
  closesAt: z.string().datetime(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    const r = await pool.query(
      `SELECT e.*,
        (SELECT COUNT(*)::int FROM "VotePosition" p WHERE p."electionId"=e.id) AS "positionCount",
        (SELECT COUNT(*)::int FROM "VoteVoter" v WHERE v."electionId"=e.id) AS "voterCount",
        (SELECT COUNT(*)::int FROM "VoteVoter" v WHERE v."electionId"=e.id AND v."hasVoted"=TRUE) AS "votedCount",
        (SELECT COUNT(*)::int FROM "VoteCandidate" c WHERE c."electionId"=e.id) AS "candidateCount"
       FROM "VoteElection" e WHERE ${where.join(' AND ')} ORDER BY e."opensAt" DESC LIMIT 200`, params)
    return NextResponse.json({ elections: r.rows })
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
    if (new Date(d.closesAt) <= new Date(d.opensAt)) return NextResponse.json({ error: 'closesAt must be after opensAt' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "VoteElection" (id,"organizationId",name,code,kind,description,"opensAt","closesAt",status,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7::timestamp,$8::timestamp,'DRAFT',$9,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.name, d.code, d.kind, d.description || null, d.opensAt, d.closesAt, s.userId || null]
    )
    await pool.query(`INSERT INTO "VoteAuditLog" (id,"organizationId","electionId",action,"entityType","entityId",actor,"createdAt") VALUES ($1,$2,$3,'ELECTION_CREATED','VoteElection',$3,$4,NOW())`, [require('crypto').randomUUID(), s.organizationId, id, s.userId || null])
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'VoteElection', entityId: id }) } catch {}
    return NextResponse.json({ election: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    if (e?.code === '23505') return NextResponse.json({ error: 'Election code already exists' }, { status: 409 })
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}