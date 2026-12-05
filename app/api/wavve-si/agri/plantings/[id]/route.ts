export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  status: z.enum(['PLANNED','GROWING','HARVESTED','FAILED','CANCELLED']).optional(),
  expectedHarvestAt: z.string().datetime().nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`SELECT p.*, f.name AS "farmName", fld.name AS "fieldName", c.name AS "cropName" FROM "AgriPlanting" p LEFT JOIN "AgriFarm" f ON f.id=p."farmId" LEFT JOIN "AgriField" fld ON fld.id=p."fieldId" LEFT JOIN "AgriCrop" c ON c.id=p."cropId" WHERE p.id=$1 AND p."organizationId"=$2`, [params.id, s.organizationId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const harvests = await pool.query(`SELECT * FROM "AgriHarvest" WHERE "plantingId"=$1 ORDER BY "harvestedAt" DESC`, [params.id])
    return NextResponse.json({ planting: r.rows[0], harvests: harvests.rows })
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
    for (const k of ['status','notes'] as const) {
      if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (d.expectedHarvestAt !== undefined) { vals.push(d.expectedHarvestAt); sets.push(`"expectedHarvestAt" = $${vals.length}::timestamp`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "AgriPlanting" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'AgriPlanting', entityId: params.id }) } catch {}
    return NextResponse.json({ planting: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "AgriPlanting" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'AgriPlanting', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}