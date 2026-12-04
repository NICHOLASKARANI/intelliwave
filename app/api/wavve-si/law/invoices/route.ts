export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  clientId: z.string().min(1),
  matterId: z.string().optional().nullable(),
  dueDate: z.string().datetime().optional().nullable(),
  subtotalKes: z.number().nonnegative(),
  taxKes: z.number().nonnegative().default(0),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const clientId = sp.get('clientId')
    const where = ['i."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`i.status = $${params.length}`) }
    if (clientId) { params.push(clientId); where.push(`i."clientId" = $${params.length}`) }
    const r = await pool.query(`SELECT i.*, c.name AS "clientName", m."matterNumber" FROM "LawInvoice" i LEFT JOIN "LawClient" c ON c.id=i."clientId" LEFT JOIN "LawMatter" m ON m.id=i."matterId" WHERE ${where.join(' AND ')} ORDER BY i."issueDate" DESC LIMIT 200`, params)
    return NextResponse.json({ invoices: r.rows })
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
    const own = await pool.query(`SELECT id FROM "LawClient" WHERE id=$1 AND "organizationId"=$2`, [d.clientId, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    const dateStr = new Date().toISOString().slice(0,10).replace(/-/g,'')
    const seq = await pool.query(`SELECT COUNT(*)::int AS c FROM "LawInvoice" WHERE "organizationId"=$1 AND "invoiceNumber" LIKE $2`, [s.organizationId, `INV-${dateStr}-%`])
    const invoiceNumber = `INV-${dateStr}-${String(seq.rows[0].c + 1).padStart(3,'0')}`
    const total = Number(d.subtotalKes) + Number(d.taxKes)
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "LawInvoice" (id,"organizationId","clientId","matterId","invoiceNumber","issueDate","dueDate","subtotalKes","taxKes","totalKes",status,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,NOW(),$6::timestamp,$7,$8,$9,'ISSUED',NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.clientId, d.matterId || null, invoiceNumber, d.dueDate || null, d.subtotalKes, d.taxKes, total]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'LawInvoice', entityId: id }) } catch {}
    return NextResponse.json({ invoice: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}