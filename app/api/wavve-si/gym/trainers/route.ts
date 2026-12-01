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
  specialty: z.enum(['STRENGTH','YOGA','PILATES','HIIT','CARDIO','CROSSFIT','GENERAL']).optional().nullable(),
  hourlyRateKes: z.number().nonnegative().optional().nullable(),
  bio: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    const r = await pool.query(`SELECT * FROM "GymTrainer" WHERE ${where.join(' AND ')} ORDER BY name LIMIT 200`, params)
    return NextResponse.json({ trainers: r.rows })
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
      `INSERT INTO "GymTrainer" (id,"organizationId",name,email,phone,specialty,"hourlyRateKes",bio,status,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE',NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.name, d.email || null, d.phone || null, d.specialty || null, d.hourlyRateKes ?? null, d.bio || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'GymTrainer', entityId: id }) } catch {}
    return NextResponse.json({ trainer: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}