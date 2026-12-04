export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  lawyer: z.string().trim().min(1).max(120).optional(),
  activity: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  minutes: z.number().int().nonnegative().max(1440).optional(),
  hourlyRateKes: z.number().nonnegative().optional(),
  billable: z.boolean().optional(),
  invoiced: z.boolean().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`SELECT t.*, m."matterNumber", m.title AS "matterTitle" FROM "LawTimeEntry" t LEFT JOIN "LawMatter" m ON m.id=t."matterId" WHERE t.id=$1 AND t."organizationId"=$2`, [params.id, s.organizationId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ timeEntry: r.rows[0] })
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
    const cur = await pool.query(`SELECT minutes, "hourlyRateKes" FROM "LawTimeEntry" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (cur.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const newMinutes = d.minutes !== undefined ? d.minutes : Number(cur.rows[0].minutes)
    const newRate = d.hourlyRateKes !== undefined ? d.hourlyRateKes : Number(cur.rows[0].hourlyRateKes)
    const sets: string[] = []; const vals: any[] = []
    for (const k of ['lawyer','activity','description','billable','invoiced'] as const) {
      if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    vals.push(newMinutes); sets.push(`"minutes" = $${vals.length}`)
    vals.push(newRate); sets.push(`"hourlyRateKes" = $${vals.length}`)
    vals.push((newMinutes / 60) * newRate); sets.push(`"amountKes" = $${vals.length}`)
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "LawTimeEntry" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'LawTimeEntry', entityId: params.id }) } catch {}
    return NextResponse.json({ timeEntry: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "LawTimeEntry" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'LawTimeEntry', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}