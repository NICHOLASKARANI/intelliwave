export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  matterId: z.string().min(1),
  kind: z.enum(['HEARING','FILING_DEADLINE','MENTION','JUDGMENT','MEDIATION','OTHER']).default('HEARING'),
  title: z.string().trim().min(1).max(200),
  scheduledAt: z.string().datetime(),
  court: z.string().max(200).optional().nullable(),
  judge: z.string().max(120).optional().nullable(),
  location: z.string().max(200).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const matterId = sp.get('matterId')
    const upcoming = sp.get('upcoming')
    const where = ['c."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (matterId) { params.push(matterId); where.push(`c."matterId" = $${params.length}`) }
    if (upcoming === 'true') { where.push(`c."scheduledAt" >= NOW()`) }
    const r = await pool.query(`SELECT c.*, m."matterNumber", m.title AS "matterTitle" FROM "LawCourtDate" c LEFT JOIN "LawMatter" m ON m.id=c."matterId" WHERE ${where.join(' AND ')} ORDER BY c."scheduledAt" ASC LIMIT 300`, params)
    return NextResponse.json({ courtDates: r.rows })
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
      `INSERT INTO "LawCourtDate" (id,"organizationId","matterId",kind,title,"scheduledAt",court,judge,location,notes,status,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6::timestamp,$7,$8,$9,$10,'SCHEDULED',NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.matterId, d.kind, d.title, d.scheduledAt, d.court || null, d.judge || null, d.location || null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'LawCourtDate', entityId: id }) } catch {}
    return NextResponse.json({ courtDate: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}