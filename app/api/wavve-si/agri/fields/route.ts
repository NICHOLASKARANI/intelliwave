export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  farmId: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  code: z.string().trim().min(1).max(40),
  sizeAcres: z.number().nonnegative().optional().nullable(),
  soilType: z.string().max(60).optional().nullable(),
  irrigationType: z.enum(['RAIN_FED','DRIP','SPRINKLER','FURROW']).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const farmId = req.nextUrl.searchParams.get('farmId')
    const where = ['fld."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (farmId) { params.push(farmId); where.push(`fld."farmId" = $${params.length}`) }
    const r = await pool.query(
      `SELECT fld.*, f.name AS "farmName", f.code AS "farmCode",
        (SELECT COUNT(*)::int FROM "AgriPlanting" p WHERE p."fieldId"=fld.id AND p.status='GROWING') AS "activePlantings"
       FROM "AgriField" fld LEFT JOIN "AgriFarm" f ON f.id=fld."farmId"
       WHERE ${where.join(' AND ')} ORDER BY fld.name LIMIT 300`, params)
    return NextResponse.json({ fields: r.rows })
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
    const own = await pool.query(`SELECT id FROM "AgriFarm" WHERE id=$1 AND "organizationId"=$2`, [d.farmId, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Farm not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AgriField" (id,"organizationId","farmId",name,code,"sizeAcres","soilType","irrigationType",status,notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE',$9,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.farmId, d.name, d.code, d.sizeAcres ?? null, d.soilType || null, d.irrigationType || null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'AgriField', entityId: id }) } catch {}
    return NextResponse.json({ field: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}