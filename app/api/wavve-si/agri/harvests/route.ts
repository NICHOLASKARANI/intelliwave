export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  farmId: z.string().min(1),
  plantingId: z.string().optional().nullable(),
  cropId: z.string().optional().nullable(),
  harvestedAt: z.string().datetime().optional().nullable(),
  quantity: z.number().positive(),
  unit: z.string().max(20).default('kg'),
  qualityGrade: z.enum(['A','B','C','REJECT']).default('A'),
  moisturePct: z.number().nonnegative().max(100).optional().nullable(),
  revenueKes: z.number().nonnegative().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const farmId = req.nextUrl.searchParams.get('farmId')
    const where = ['h."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (farmId) { params.push(farmId); where.push(`h."farmId" = $${params.length}`) }
    const r = await pool.query(`SELECT h.*, f.name AS "farmName", c.name AS "cropName" FROM "AgriHarvest" h LEFT JOIN "AgriFarm" f ON f.id=h."farmId" LEFT JOIN "AgriCrop" c ON c.id=h."cropId" WHERE ${where.join(' AND ')} ORDER BY h."harvestedAt" DESC LIMIT 300`, params)
    return NextResponse.json({ harvests: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  const s = await requireTenant(req)
  if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json().catch(() => ({}))
  const parsed = CreateSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
  const d = parsed.data
  const farm = await pool.query(`SELECT id FROM "AgriFarm" WHERE id=$1 AND "organizationId"=$2`, [d.farmId, s.organizationId])
  if (farm.rows.length === 0) return NextResponse.json({ error: 'Farm not found' }, { status: 404 })
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const id = require('crypto').randomUUID()
    const r = await client.query(
      `INSERT INTO "AgriHarvest" (id,"organizationId","farmId","plantingId","cropId","harvestedAt",quantity,unit,"qualityGrade","moisturePct","revenueKes",notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6::timestamp,$7,$8,$9,$10,$11,$12,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.farmId, d.plantingId || null, d.cropId || null, d.harvestedAt || new Date().toISOString(), d.quantity, d.unit, d.qualityGrade, d.moisturePct ?? null, d.revenueKes ?? null, d.notes || null]
    )
    if (d.plantingId) {
      await client.query(`UPDATE "AgriPlanting" SET status='HARVESTED', "updatedAt"=NOW() WHERE id=$1`, [d.plantingId])
    }
    await client.query('COMMIT')
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'AgriHarvest', entityId: id }) } catch {}
    return NextResponse.json({ harvest: r.rows[0] }, { status: 201 })
  } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
}