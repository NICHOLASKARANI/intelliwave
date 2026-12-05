export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  electionId: z.string().min(1),
  positionId: z.string().min(1),
  fullName: z.string().trim().min(1).max(200),
  code: z.string().trim().min(1).max(20),
  bio: z.string().max(2000).optional().nullable(),
  photoUrl: z.string().url().optional().nullable().or(z.literal('').transform(() => null)),
  partyName: z.string().max(120).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const electionId = sp.get('electionId')
    const positionId = sp.get('positionId')
    const where = ['c."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (electionId) { params.push(electionId); where.push(`c."electionId" = $${params.length}`) }
    if (positionId) { params.push(positionId); where.push(`c."positionId" = $${params.length}`) }
    const r = await pool.query(
      `SELECT c.*, p.name AS "positionName" FROM "VoteCandidate" c LEFT JOIN "VotePosition" p ON p.id=c."positionId"
       WHERE ${where.join(' AND ')} ORDER BY p."displayOrder", c.fullName LIMIT 300`, params)
    return NextResponse.json({ candidates: r.rows })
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
    const pos = await pool.query(`SELECT id FROM "VotePosition" WHERE id=$1 AND "electionId"=$2 AND "organizationId"=$3`, [d.positionId, d.electionId, s.organizationId])
    if (pos.rows.length === 0) return NextResponse.json({ error: 'Position not found for election' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "VoteCandidate" (id,"organizationId","electionId","positionId","fullName",code,bio,"photoUrl","partyName",status,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'ACTIVE',NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.electionId, d.positionId, d.fullName, d.code, d.bio || null, d.photoUrl || null, d.partyName || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'VoteCandidate', entityId: id }) } catch {}
    return NextResponse.json({ candidate: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    if (e?.code === '23505') return NextResponse.json({ error: 'Candidate code already exists for this position' }, { status: 409 })
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}