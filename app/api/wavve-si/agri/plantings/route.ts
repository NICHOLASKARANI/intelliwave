export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  farmId: z.string().min(1),
  fieldId: z.string().min(1),
  cropId: z.string().min(1),
  plantedAt: z.string().datetime(),
  seedRateKg: z.number().nonnegative().optional().nullable(),
  expectedHarvestAt: z.string().datetime().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const farmId = sp.get('farmId')
    const status = sp.get('status')
    const where = ['p."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (farmId) { params.push(farmId); where.push(`p."farmId" = $${params.length}`) }
    if (status) { params.push(status); where.push(`p.status = $${params.length}`) }
    const r = await pool.query(
      `SELECT p.*, f.name AS "farmName", fld.name AS "fieldName", c.name AS "cropName", c.category AS "cropCategory"
       FROM "AgriPlanting" p
       LEFT JOIN "AgriFarm" f ON f.id=p."farmId"
       LEFT JOIN "AgriField" fld ON fld.id=p."fieldId"
       LEFT JOIN "AgriCrop" c ON c.id=p."cropId"
       WHERE ${where.join(' AND ')} ORDER BY p."plantedAt" DESC LIMIT 300`, params)
    return NextResponse.json({ plantings: r.rows })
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
    // verify farm + field + crop belong to org
    const farm = await pool.query(`SELECT id FROM "AgriFarm" WHERE id=$1 AND "organizationId"=$2`, [d.farmId, s.organizationId])
    if (farm.rows.length === 0) return NextResponse.json({ error: 'Farm not found' }, { status: 404 })
    const fld = await pool.query(`SELECT id FROM "AgriField" WHERE id=$1 AND "organizationId"=$2`, [d.fieldId, s.organizationId])
    if (fld.rows.length === 0) return NextResponse.json({ error: 'Field not found' }, { status: 404 })
    const crop = await pool.query(`SELECT id FROM "AgriCrop" WHERE id=$1 AND "organizationId"=$2`, [d.cropId, s.organizationId])
    if (crop.rows.length === 0) return NextResponse.json({ error: 'Crop not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AgriPlanting" (id,"organizationId","farmId","fieldId","cropId","plantedAt","seedRateKg","expectedHarvestAt",status,notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6::timestamp,$7,$8::timestamp,'GROWING',$9,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.farmId, d.fieldId, d.cropId, d.plantedAt, d.seedRateKg ?? null, d.expectedHarvestAt || null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'AgriPlanting', entityId: id }) } catch {}
    return NextResponse.json({ planting: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}