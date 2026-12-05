export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  farmId: z.string().min(1),
  cropId: z.string().optional().nullable(),
  buyerName: z.string().trim().min(1).max(120),
  buyerPhone: z.string().max(30).optional().nullable(),
  quantity: z.number().positive(),
  unit: z.string().max(20).default('kg'),
  pricePerUnitKes: z.number().nonnegative(),
  channel: z.enum(['MARKET','WHOLESALE','DIRECT','COOPERATIVE','EXPORT','OTHER']).default('MARKET'),
  paymentStatus: z.enum(['PAID','PENDING','PARTIAL']).default('PAID'),
  notes: z.string().max(500).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const farmId = req.nextUrl.searchParams.get('farmId')
    const where = ['sa."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (farmId) { params.push(farmId); where.push(`sa."farmId" = $${params.length}`) }
    const r = await pool.query(`SELECT sa.*, f.name AS "farmName", c.name AS "cropName" FROM "AgriSale" sa LEFT JOIN "AgriFarm" f ON f.id=sa."farmId" LEFT JOIN "AgriCrop" c ON c.id=sa."cropId" WHERE ${where.join(' AND ')} ORDER BY sa."soldAt" DESC LIMIT 300`, params)
    return NextResponse.json({ sales: r.rows })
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
    const total = Number(d.quantity) * Number(d.pricePerUnitKes)
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AgriSale" (id,"organizationId","farmId","cropId","soldAt","buyerName","buyerPhone",quantity,unit,"pricePerUnitKes","totalKes",channel,"paymentStatus",notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,NOW(),$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.farmId, d.cropId || null, d.buyerName, d.buyerPhone || null, d.quantity, d.unit, d.pricePerUnitKes, total, d.channel, d.paymentStatus, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'AgriSale', entityId: id }) } catch {}
    return NextResponse.json({ sale: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}