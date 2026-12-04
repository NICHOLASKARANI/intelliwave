export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  kind: z.enum(['INDIVIDUAL','CORPORATE','GOVERNMENT']).default('INDIVIDUAL'),
  email: z.string().email().optional().nullable().or(z.literal('').transform(() => null)),
  phone: z.string().max(30).optional().nullable(),
  address: z.string().max(500).optional().nullable(),
  idNumber: z.string().max(60).optional().nullable(),
  kraPin: z.string().max(40).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const q = req.nextUrl.searchParams.get('q')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR phone ILIKE $${params.length} OR email ILIKE $${params.length} OR "kraPin" ILIKE $${params.length})`) }
    const r = await pool.query(`SELECT c.*, (SELECT COUNT(*)::int FROM "LawMatter" m WHERE m."clientId"=c.id AND m.status='OPEN') AS "openMatters" FROM "LawClient" c WHERE ${where.map(w => 'c.' + w.replace(/^"/, '"')).join(' AND ')} ORDER BY c."createdAt" DESC LIMIT 300`, params)
    return NextResponse.json({ clients: r.rows })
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
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "LawClient" (id,"organizationId",name,kind,email,phone,address,"idNumber","kraPin",notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.name, d.kind, d.email || null, d.phone || null, d.address || null, d.idNumber || null, d.kraPin || null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'LawClient', entityId: id }) } catch {}
    return NextResponse.json({ client: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}