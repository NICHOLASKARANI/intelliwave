export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  matterType: z.enum(['LITIGATION','CORPORATE','CONVEYANCING','FAMILY','CRIMINAL','EMPLOYMENT','IP','TAX','OTHER']).optional(),
  description: z.string().max(2000).nullable().optional(),
  court: z.string().max(200).nullable().optional(),
  opposingParty: z.string().max(200).nullable().optional(),
  status: z.enum(['OPEN','ON_HOLD','WON','LOST','SETTLED','CLOSED']).optional(),
  priority: z.enum(['LOW','NORMAL','HIGH','URGENT']).optional(),
  leadLawyer: z.string().max(120).nullable().optional(),
  feeStructure: z.enum(['HOURLY','FLAT','CONTINGENCY','RETAINER']).optional(),
  retainerKes: z.number().nonnegative().nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const m = await pool.query(`SELECT m.*, c.name AS "clientName", c.phone AS "clientPhone" FROM "LawMatter" m LEFT JOIN "LawClient" c ON c.id=m."clientId" WHERE m.id=$1 AND m."organizationId"=$2`, [params.id, s.organizationId])
    if (m.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const [tasks, times, courtDates, docs, invoices] = await Promise.all([
      pool.query(`SELECT * FROM "LawTask" WHERE "matterId"=$1 ORDER BY "dueAt" ASC NULLS LAST LIMIT 50`, [params.id]),
      pool.query(`SELECT * FROM "LawTimeEntry" WHERE "matterId"=$1 ORDER BY "workedAt" DESC LIMIT 50`, [params.id]),
      pool.query(`SELECT * FROM "LawCourtDate" WHERE "matterId"=$1 ORDER BY "scheduledAt" ASC LIMIT 50`, [params.id]),
      pool.query(`SELECT * FROM "LawDocument" WHERE "matterId"=$1 ORDER BY "createdAt" DESC LIMIT 50`, [params.id]),
      pool.query(`SELECT * FROM "LawInvoice" WHERE "matterId"=$1 ORDER BY "issueDate" DESC LIMIT 30`, [params.id]),
    ])
    const timeTotal = await pool.query(`SELECT COALESCE(SUM("amountKes"),0)::float AS total, COUNT(*)::int AS cnt FROM "LawTimeEntry" WHERE "matterId"=$1`, [params.id])
    return NextResponse.json({
      matter: m.rows[0], tasks: tasks.rows, timeEntries: times.rows,
      courtDates: courtDates.rows, documents: docs.rows, invoices: invoices.rows,
      timeStats: timeTotal.rows[0]
    })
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
    for (const k of ['title','matterType','description','court','opposingParty','status','priority','leadLawyer','feeStructure','retainerKes'] as const) {
      if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (d.status === 'CLOSED' || d.status === 'WON' || d.status === 'LOST' || d.status === 'SETTLED') sets.push(`"closedAt" = COALESCE("closedAt", NOW())`)
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "LawMatter" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'LawMatter', entityId: params.id }) } catch {}
    return NextResponse.json({ matter: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "LawMatter" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'LawMatter', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}