export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  matterId: z.string().min(1),
  title: z.string().trim().min(1).max(300),
  kind: z.enum(['PLEADING','CONTRACT','EVIDENCE','CORRESPONDENCE','COURT_ORDER','OTHER']).default('PLEADING'),
  externalUrl: z.string().url().optional().nullable().or(z.literal('').transform(() => null)),
  filedAt: z.string().datetime().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const matterId = req.nextUrl.searchParams.get('matterId')
    const where = ['d."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (matterId) { params.push(matterId); where.push(`d."matterId" = $${params.length}`) }
    const r = await pool.query(`SELECT d.*, m."matterNumber", m.title AS "matterTitle" FROM "LawDocument" d LEFT JOIN "LawMatter" m ON m.id=d."matterId" WHERE ${where.join(' AND ')} ORDER BY d."createdAt" DESC LIMIT 300`, params)
    return NextResponse.json({ documents: r.rows })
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
    const own = await pool.query(`SELECT id FROM "LawMatter" WHERE id=$1 AND "organizationId"=$2`, [d.matterId, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Matter not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "LawDocument" (id,"organizationId","matterId",title,kind,"externalUrl","filedAt",notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7::timestamp,$8,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.matterId, d.title, d.kind, d.externalUrl || null, d.filedAt || null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'LawDocument', entityId: id }) } catch {}
    return NextResponse.json({ document: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}