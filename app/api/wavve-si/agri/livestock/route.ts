export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  farmId: z.string().min(1),
  tag: z.string().trim().min(1).max(40),
  species: z.enum(['CATTLE','GOAT','SHEEP','POULTRY','PIG','RABBIT','OTHER']).default('CATTLE'),
  breed: z.string().max(60).optional().nullable(),
  count: z.number().int().positive().default(1),
  birthDate: z.string().datetime().optional().nullable(),
  sex: z.enum(['MALE','FEMALE','MIXED']).optional().nullable(),
  healthStatus: z.enum(['HEALTHY','SICK','TREATMENT','QUARANTINE']).default('HEALTHY'),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const farmId = req.nextUrl.searchParams.get('farmId')
    const where = ['l."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (farmId) { params.push(farmId); where.push(`l."farmId" = $${params.length}`) }
    const r = await pool.query(`SELECT l.*, f.name AS "farmName" FROM "AgriLivestock" l LEFT JOIN "AgriFarm" f ON f.id=l."farmId" WHERE ${where.join(' AND ')} ORDER BY l.tag LIMIT 300`, params)
    return NextResponse.json({ livestock: r.rows })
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
    const farm = await pool.query(`SELECT id FROM "AgriFarm" WHERE id=$1 AND "organizationId"=$2`, [d.farmId, s.organizationId])
    if (farm.rows.length === 0) return NextResponse.json({ error: 'Farm not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AgriLivestock" (id,"organizationId","farmId",tag,species,breed,count,"birthDate",sex,"healthStatus",notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::timestamp,$9,$10,$11,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.farmId, d.tag, d.species, d.breed || null, d.count, d.birthDate || null, d.sex || null, d.healthStatus, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'AgriLivestock', entityId: id }) } catch {}
    return NextResponse.json({ livestock: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    if (e?.code === '23505') return NextResponse.json({ error: 'Tag already exists on this farm' }, { status: 409 })
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}