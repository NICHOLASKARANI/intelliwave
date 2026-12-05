export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  farmId: z.string().min(1),
  type: z.enum(['SEED','FERTILIZER','PESTICIDE','HERBICIDE','FEED','EQUIPMENT','OTHER']),
  itemName: z.string().trim().min(1).max(200),
  quantity: z.number().positive(),
  unit: z.string().max(20).default('kg'),
  unitCostKes: z.number().nonnegative(),
  supplier: z.string().max(120).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const farmId = req.nextUrl.searchParams.get('farmId')
    const where = ['i."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (farmId) { params.push(farmId); where.push(`i."farmId" = $${params.length}`) }
    const r = await pool.query(`SELECT i.*, f.name AS "farmName" FROM "AgriInput" i LEFT JOIN "AgriFarm" f ON f.id=i."farmId" WHERE ${where.join(' AND ')} ORDER BY i."purchasedAt" DESC LIMIT 300`, params)
    return NextResponse.json({ inputs: r.rows })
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
    const total = Number(d.quantity) * Number(d.unitCostKes)
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AgriInput" (id,"organizationId","farmId","purchasedAt",type,"itemName",quantity,unit,"unitCostKes","totalKes",supplier,notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,NOW(),$4,$5,$6,$7,$8,$9,$10,$11,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.farmId, d.type, d.itemName, d.quantity, d.unit, d.unitCostKes, total, d.supplier || null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'AgriInput', entityId: id }) } catch {}
    return NextResponse.json({ input: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}