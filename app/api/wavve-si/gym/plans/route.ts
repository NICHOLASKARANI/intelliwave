export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().max(500).optional().nullable(),
  kind: z.enum(['MONTHLY','ANNUAL','CLASS_PACK','DAY_PASS','CORPORATE']).default('MONTHLY'),
  durationDays: z.number().int().positive().max(3650).default(30),
  priceKes: z.number().nonnegative(),
  classCredits: z.number().int().nonnegative().default(0),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const active = req.nextUrl.searchParams.get('active')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (active === 'true' || active === 'false') { params.push(active === 'true'); where.push(`"isActive" = $${params.length}`) }
    const r = await pool.query(`SELECT * FROM "GymPlan" WHERE ${where.join(' AND ')} ORDER BY kind, name LIMIT 100`, params)
    return NextResponse.json({ plans: r.rows })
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
      `INSERT INTO "GymPlan" (id,"organizationId",name,description,kind,"durationDays","priceKes","classCredits","isActive","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,TRUE,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.name, d.description || null, d.kind, d.durationDays, d.priceKes, d.classCredits]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'GymPlan', entityId: id }) } catch {}
    return NextResponse.json({ plan: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}