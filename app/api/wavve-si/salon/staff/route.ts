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
  role: z.enum(['STYLIST','THERAPIST','NAIL_TECH','MANAGER','RECEPTIONIST']).default('STYLIST'),
  commissionPct: z.number().min(0).max(100).default(0),
  hiredAt: z.string().datetime().optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const role = req.nextUrl.searchParams.get('role')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (role) { params.push(role); where.push(`role = $${params.length}`) }
    const r = await pool.query(`SELECT * FROM "SalonStaff" WHERE ${where.join(' AND ')} ORDER BY name LIMIT 200`, params)
    return NextResponse.json({ staff: r.rows })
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
      `INSERT INTO "SalonStaff" (id,"organizationId",name,email,phone,role,"commissionPct","isActive","hiredAt","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,TRUE,$8::timestamp,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.name, d.email || null, d.phone || null, d.role, d.commissionPct, d.hiredAt || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'SalonStaff', entityId: id }) } catch {}
    return NextResponse.json({ staffMember: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}