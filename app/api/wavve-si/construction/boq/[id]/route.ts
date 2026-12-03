export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  itemCode: z.string().max(40).nullable().optional(),
  description: z.string().trim().min(1).max(500).optional(),
  category: z.enum(['MATERIAL','LABOR','EQUIPMENT','SUBCONTRACT','OTHER']).optional(),
  unit: z.string().trim().min(1).max(20).optional(),
  quantity: z.number().nonnegative().optional(),
  rateKes: z.number().nonnegative().optional(),
  notes: z.string().max(1000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`SELECT b.*, p.code AS "projectCode", p.name AS "projectName" FROM "ConstructionBoqItem" b LEFT JOIN "ConstructionProject" p ON p.id=b."projectId" WHERE b.id=$1 AND b."organizationId"=$2`, [params.id, s.organizationId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ boqItem: r.rows[0] })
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
    const cur = await pool.query(`SELECT quantity, "rateKes" FROM "ConstructionBoqItem" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (cur.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const newQty = d.quantity !== undefined ? d.quantity : Number(cur.rows[0].quantity)
    const newRate = d.rateKes !== undefined ? d.rateKes : Number(cur.rows[0].rateKes)
    const sets: string[] = []; const vals: any[] = []
    for (const k of ['itemCode','description','category','unit','notes'] as const) {
      if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    vals.push(newQty); sets.push(`"quantity" = $${vals.length}`)
    vals.push(newRate); sets.push(`"rateKes" = $${vals.length}`)
    vals.push(newQty * newRate); sets.push(`"totalKes" = $${vals.length}`)
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "ConstructionBoqItem" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'ConstructionBoqItem', entityId: params.id }) } catch {}
    return NextResponse.json({ boqItem: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "ConstructionBoqItem" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'ConstructionBoqItem', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}