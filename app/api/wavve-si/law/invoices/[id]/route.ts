export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  status: z.enum(['DRAFT','ISSUED','PARTIALLY_PAID','PAID','OVERDUE','CANCELLED']).optional(),
  dueDate: z.string().datetime().nullable().optional(),
  subtotalKes: z.number().nonnegative().optional(),
  taxKes: z.number().nonnegative().optional(),
  notes: z.string().max(1000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`SELECT i.*, c.name AS "clientName", m."matterNumber" FROM "LawInvoice" i LEFT JOIN "LawClient" c ON c.id=i."clientId" LEFT JOIN "LawMatter" m ON m.id=i."matterId" WHERE i.id=$1 AND i."organizationId"=$2`, [params.id, s.organizationId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ invoice: r.rows[0] })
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
    const cur = await pool.query(`SELECT "subtotalKes", "taxKes" FROM "LawInvoice" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (cur.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const newSub = d.subtotalKes !== undefined ? d.subtotalKes : Number(cur.rows[0].subtotalKes)
    const newTax = d.taxKes !== undefined ? d.taxKes : Number(cur.rows[0].taxKes)
    const sets: string[] = []; const vals: any[] = []
    for (const k of ['status','notes'] as const) {
      if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (d.dueDate !== undefined) { vals.push(d.dueDate); sets.push(`"dueDate" = $${vals.length}::timestamp`) }
    vals.push(newSub); sets.push(`"subtotalKes" = $${vals.length}`)
    vals.push(newTax); sets.push(`"taxKes" = $${vals.length}`)
    vals.push(newSub + newTax); sets.push(`"totalKes" = $${vals.length}`)
    if (d.status === 'PAID') sets.push(`"paidAt" = NOW()`)
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "LawInvoice" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'LawInvoice', entityId: params.id }) } catch {}
    return NextResponse.json({ invoice: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}