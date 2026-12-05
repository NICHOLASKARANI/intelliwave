export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  code: z.string().trim().min(1).max(40),
  location: z.string().max(200).optional().nullable(),
  county: z.string().max(60).optional().nullable(),
  sizeAcres: z.number().nonnegative().optional().nullable(),
  ownerName: z.string().max(120).optional().nullable(),
  ownerPhone: z.string().max(30).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    const r = await pool.query(
      `SELECT f.*,
        (SELECT COUNT(*)::int FROM "AgriField" fld WHERE fld."farmId"=f.id) AS "fieldCount",
        (SELECT COUNT(*)::int FROM "AgriPlanting" p WHERE p."farmId"=f.id AND p.status='GROWING') AS "activePlantings",
        (SELECT COUNT(*)::int FROM "AgriLivestock" l WHERE l."farmId"=f.id) AS "livestockBatches",
        (SELECT COALESCE(SUM("totalKes"),0)::float FROM "AgriSale" s WHERE s."farmId"=f.id AND s."soldAt" >= date_trunc('month', NOW())) AS "monthSalesKes"
       FROM "AgriFarm" f WHERE ${where.join(' AND ')} ORDER BY f."createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ farms: r.rows })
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
      `INSERT INTO "AgriFarm" (id,"organizationId",name,code,location,county,"sizeAcres","ownerName","ownerPhone",status,notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'ACTIVE',$10,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.name, d.code, d.location || null, d.county || null, d.sizeAcres ?? null, d.ownerName || null, d.ownerPhone || null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'AgriFarm', entityId: id }) } catch {}
    return NextResponse.json({ farm: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    if (e?.code === '23505') return NextResponse.json({ error: 'Farm code already exists' }, { status: 409 })
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}