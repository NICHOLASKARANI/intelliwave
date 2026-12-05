export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  electionId: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  code: z.string().trim().min(1).max(40),
  description: z.string().max(1000).optional().nullable(),
  seatsAvailable: z.number().int().positive().max(50).default(1),
  displayOrder: z.number().int().nonnegative().default(0),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const electionId = req.nextUrl.searchParams.get('electionId')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (electionId) { params.push(electionId); where.push(`"electionId" = $${params.length}`) }
    const r = await pool.query(
      `SELECT p.*,
        (SELECT COUNT(*)::int FROM "VoteCandidate" c WHERE c."positionId"=p.id AND c.status='ACTIVE') AS "candidateCount"
       FROM "VotePosition" p WHERE ${where.join(' AND ')} ORDER BY "displayOrder", name LIMIT 300`, params)
    return NextResponse.json({ positions: r.rows })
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
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "VotePosition" (id,"organizationId","electionId",name,code,description,"seatsAvailable","displayOrder","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.electionId, d.name, d.code, d.description || null, d.seatsAvailable, d.displayOrder]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'VotePosition', entityId: id }) } catch {}
    return NextResponse.json({ position: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    if (e?.code === '23505') return NextResponse.json({ error: 'Position code already exists for this election' }, { status: 409 })
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}