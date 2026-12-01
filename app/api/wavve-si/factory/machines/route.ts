export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  code: z.string().trim().min(1).max(40),
  type: z.enum(['GENERAL','CNC','PRESS','CONVEYOR','ROBOT','OVEN','PACKAGING','COMPRESSOR']).default('GENERAL'),
  location: z.string().trim().max(200).optional().nullable(),
  manufacturer: z.string().trim().max(200).optional().nullable(),
  model: z.string().trim().max(200).optional().nullable(),
  serialNumber: z.string().trim().max(200).optional().nullable(),
  installedAt: z.string().datetime().optional().nullable(),
  nextMaintenanceAt: z.string().datetime().optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    const r = await pool.query(`SELECT * FROM "Machine" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ machines: r.rows })
  } catch (e: any) {
    console.error('[machines GET]', e?.message)
    return NextResponse.json({ error: 'Failed to load machines' }, { status: 500 })
  }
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
      `INSERT INTO "Machine" (id,"organizationId",name,code,type,location,manufacturer,model,"serialNumber",status,"healthScore","installedAt","nextMaintenanceAt","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'ACTIVE',100,$10::timestamp,$11::timestamp,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.name, d.code, d.type, d.location || null, d.manufacturer || null, d.model || null, d.serialNumber || null, d.installedAt || null, d.nextMaintenanceAt || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'machine.created', entityType: 'Machine', entityId: id }) } catch {}
    return NextResponse.json({ machine: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[machines POST]', e?.message)
    if (e?.code === '23505') return NextResponse.json({ error: 'Machine code already exists' }, { status: 409 })
    return NextResponse.json({ error: 'Failed to create machine' }, { status: 500 })
  }
}