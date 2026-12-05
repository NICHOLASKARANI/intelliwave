export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  code: z.string().trim().min(1).max(40),
  kind: z.enum(['COMPLAINT','INCIDENT','REQUEST','QUESTION']).default('COMPLAINT'),
  defaultPriority: z.enum(['LOW','NORMAL','HIGH','URGENT']).default('NORMAL'),
  defaultSlaHours: z.number().int().positive().max(8760).default(48),
  description: z.string().max(500).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const active = req.nextUrl.searchParams.get('active')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (active === 'true' || active === 'false') { params.push(active === 'true'); where.push(`"isActive" = $${params.length}`) }
    const r = await pool.query(`SELECT c.*, (SELECT COUNT(*)::int FROM "IssueTicket" t WHERE t."categoryId"=c.id AND t.status NOT IN ('RESOLVED','CLOSED','CANCELLED')) AS "openTickets" FROM "IssueCategory" c WHERE ${where.map(w => 'c.' + w.replace(/^"/, '"')).join(' AND ')} ORDER BY c.kind, c.name LIMIT 200`, params)
    return NextResponse.json({ categories: r.rows })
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
      `INSERT INTO "IssueCategory" (id,"organizationId",name,code,kind,"defaultPriority","defaultSlaHours","isActive",description,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE,$8,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.name, d.code, d.kind, d.defaultPriority, d.defaultSlaHours, d.description || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'IssueCategory', entityId: id }) } catch {}
    return NextResponse.json({ category: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    if (e?.code === '23505') return NextResponse.json({ error: 'Category code already exists' }, { status: 409 })
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}