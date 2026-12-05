export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  location: z.string().max(200).nullable().optional(),
  county: z.string().max(60).nullable().optional(),
  sizeAcres: z.number().nonnegative().nullable().optional(),
  ownerName: z.string().max(120).nullable().optional(),
  ownerPhone: z.string().max(30).nullable().optional(),
  status: z.enum(['ACTIVE','INACTIVE','SEASONAL']).optional(),
  notes: z.string().max(1000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const f = await pool.query(`SELECT * FROM "AgriFarm" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (f.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const [fields, plantings, livestock, recentSales] = await Promise.all([
      pool.query(`SELECT * FROM "AgriField" WHERE "farmId"=$1 ORDER BY name`, [params.id]),
      pool.query(`SELECT p.*, c.name AS "cropName", fl.name AS "fieldName" FROM "AgriPlanting" p LEFT JOIN "AgriCrop" c ON c.id=p."cropId" LEFT JOIN "AgriField" fl ON fl.id=p."fieldId" WHERE p."farmId"=$1 AND p.status IN ('PLANNED','GROWING') ORDER BY p."plantedAt" DESC LIMIT 20`, [params.id]),
      pool.query(`SELECT * FROM "AgriLivestock" WHERE "farmId"=$1 ORDER BY tag`, [params.id]),
      pool.query(`SELECT s.*, c.name AS "cropName" FROM "AgriSale" s LEFT JOIN "AgriCrop" c ON c.id=s."cropId" WHERE s."farmId"=$1 ORDER BY s."soldAt" DESC LIMIT 10`, [params.id]),
    ])
    return NextResponse.json({ farm: f.rows[0], fields: fields.rows, plantings: plantings.rows, livestock: livestock.rows, recentSales: recentSales.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = PatchSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    const d = parsed.data
    const sets: string[] = []; const vals: any[] = []
    for (const k of ['name','location','county','sizeAcres','ownerName','ownerPhone','status','notes'] as const) {
      if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "AgriFarm" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'AgriFarm', entityId: params.id }) } catch {}
    return NextResponse.json({ farm: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "AgriFarm" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'AgriFarm', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}