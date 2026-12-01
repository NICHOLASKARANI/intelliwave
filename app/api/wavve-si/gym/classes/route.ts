export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  trainerId: z.string().optional().nullable(),
  category: z.enum(['STRENGTH','YOGA','PILATES','HIIT','CARDIO','CROSSFIT','SPIN','GENERAL']).default('GENERAL'),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  capacity: z.number().int().positive().max(500).default(20),
  location: z.string().max(200).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const from = sp.get('from')
    const to = sp.get('to')
    const where = ['c."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`c.status = $${params.length}`) }
    if (from) { params.push(from); where.push(`c."startAt" >= $${params.length}::timestamp`) }
    if (to) { params.push(to); where.push(`c."startAt" <= $${params.length}::timestamp`) }
    const r = await pool.query(
      `SELECT c.*, t.name AS "trainerName"
       FROM "GymClass" c LEFT JOIN "GymTrainer" t ON t.id=c."trainerId"
       WHERE ${where.join(' AND ')} ORDER BY c."startAt" DESC LIMIT 300`, params)
    return NextResponse.json({ classes: r.rows })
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
    const start = new Date(d.startAt); const end = new Date(d.endAt)
    if (end <= start) return NextResponse.json({ error: 'End must be after start' }, { status: 400 })
    if (d.trainerId) {
      const t = await pool.query(`SELECT id FROM "GymTrainer" WHERE id=$1 AND "organizationId"=$2`, [d.trainerId, s.organizationId])
      if (t.rows.length === 0) return NextResponse.json({ error: 'Trainer not found' }, { status: 404 })
    }
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "GymClass" (id,"organizationId",name,"trainerId",category,"startAt","endAt",capacity,"bookedCount",location,status,notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6::timestamp,$7::timestamp,$8,0,$9,'SCHEDULED',$10,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.name, d.trainerId || null, d.category, start.toISOString(), end.toISOString(), d.capacity, d.location || null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'GymClass', entityId: id }) } catch {}
    return NextResponse.json({ gymClass: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}