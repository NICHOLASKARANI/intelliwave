export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().email().optional().nullable().or(z.literal('').transform(() => null)),
  phone: z.string().max(30).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
  loyaltyTier: z.enum(['NONE','BRONZE','SILVER','GOLD','PLATINUM']).default('NONE'),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const q = sp.get('q')
    const tier = sp.get('tier')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (tier) { params.push(tier); where.push(`"loyaltyTier" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR phone ILIKE $${params.length} OR email ILIKE $${params.length})`) }
    const r = await pool.query(`SELECT * FROM "SalonClient" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 300`, params)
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
      `INSERT INTO "SalonClient" (id,"organizationId",name,email,phone,notes,"loyaltyTier","loyaltyPoints","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,0,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.name, d.email || null, d.phone || null, d.notes || null, d.loyaltyTier]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'SalonClient', entityId: id }) } catch {}
    return NextResponse.json({ client: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}