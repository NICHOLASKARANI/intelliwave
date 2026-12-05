export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  electionId: z.string().min(1),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  idNumber: z.string().max(40).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('').transform(() => null)),
  pollingStation: z.string().max(120).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const electionId = sp.get('electionId')
    const q = sp.get('q')
    const voted = sp.get('voted')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (electionId) { params.push(electionId); where.push(`"electionId" = $${params.length}`) }
    if (voted === 'true' || voted === 'false') { params.push(voted === 'true'); where.push(`"hasVoted" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`("firstName" ILIKE $${params.length} OR "lastName" ILIKE $${params.length} OR "voterNumber" ILIKE $${params.length})`) }
    const r = await pool.query(`SELECT * FROM "VoteVoter" WHERE ${where.join(' AND ')} ORDER BY "voterNumber" LIMIT 500`, params)
    return NextResponse.json({ voters: r.rows })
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
    const own = await pool.query(`SELECT id FROM "VoteElection" WHERE id=$1 AND "organizationId"=$2`, [d.electionId, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Election not found' }, { status: 404 })
    const seq = await pool.query(`SELECT COUNT(*)::int AS c FROM "VoteVoter" WHERE "electionId"=$1`, [d.electionId])
    const voterNumber = `V-${String(seq.rows[0].c + 1).padStart(6, '0')}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "VoteVoter" (id,"organizationId","electionId","voterNumber","firstName","lastName","idNumber",phone,email,"pollingStation",status,"hasVoted","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'REGISTERED',FALSE,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.electionId, voterNumber, d.firstName, d.lastName, d.idNumber || null, d.phone || null, d.email || null, d.pollingStation || null]
    )
    await pool.query(`INSERT INTO "VoteAuditLog" (id,"organizationId","electionId",action,"entityType","entityId",actor,"createdAt") VALUES ($1,$2,$3,'VOTER_REGISTERED','VoteVoter',$4,$5,NOW())`, [require('crypto').randomUUID(), s.organizationId, d.electionId, id, s.userId || null])
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'VoteVoter', entityId: id }) } catch {}
    return NextResponse.json({ voter: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}