export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  kind: z.enum(['INDIVIDUAL','CORPORATE','GOVERNMENT']).optional(),
  email: z.string().email().nullable().optional().or(z.literal('').transform(() => null)),
  phone: z.string().max(30).nullable().optional(),
  address: z.string().max(500).nullable().optional(),
  idNumber: z.string().max(60).nullable().optional(),
  kraPin: z.string().max(40).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const c = await pool.query(`SELECT * FROM "LawClient" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (c.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const matters = await pool.query(`SELECT id,"matterNumber",title,status,"matterType","openedAt" FROM "LawMatter" WHERE "clientId"=$1 ORDER BY "openedAt" DESC LIMIT 50`, [params.id])
    const invoices = await pool.query(`SELECT id,"invoiceNumber","issueDate","totalKes",status FROM "LawInvoice" WHERE "clientId"=$1 ORDER BY "issueDate" DESC LIMIT 20`, [params.id])
    return NextResponse.json({ client: c.rows[0], matters: matters.rows, invoices: invoices.rows })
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
    for (const k of ['name','kind','email','phone','address','idNumber','kraPin','notes'] as const) {
      if ((d as any)[k] !== undefined) { vals.push((d as any)[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "LawClient" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'LawClient', entityId: params.id }) } catch {}
    return NextResponse.json({ client: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const active = await pool.query(`SELECT COUNT(*)::int AS c FROM "LawMatter" WHERE "clientId"=$1 AND status='OPEN'`, [params.id])
    if (active.rows[0].c > 0) return NextResponse.json({ error: 'Cannot delete: client has open matters' }, { status: 409 })
    const r = await pool.query(`DELETE FROM "LawClient" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'LawClient', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}