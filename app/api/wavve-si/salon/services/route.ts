export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.enum(['HAIR','SPA','NAILS','MASSAGE','FACIAL','MAKEUP','OTHER']).default('HAIR'),
  description: z.string().max(500).optional().nullable(),
  durationMinutes: z.number().int().positive().max(600).default(30),
  priceKes: z.number().nonnegative(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const category = sp.get('category')
    const active = sp.get('active')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (category) { params.push(category); where.push(`category = $${params.length}`) }
    if (active === 'true' || active === 'false') { params.push(active === 'true'); where.push(`"isActive" = $${params.length}`) }
    const r = await pool.query(`SELECT * FROM "SalonService" WHERE ${where.join(' AND ')} ORDER BY category, name LIMIT 300`, params)
    return NextResponse.json({ services: r.rows })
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
      `INSERT INTO "SalonService" (id,"organizationId",name,category,description,"durationMinutes","priceKes","isActive","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.name, d.category, d.description || null, d.durationMinutes, d.priceKes]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'SalonService', entityId: id }) } catch {}
    return NextResponse.json({ service: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}