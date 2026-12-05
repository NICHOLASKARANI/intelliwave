export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  author: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(4000),
  isInternal: z.boolean().default(false),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const own = await pool.query(`SELECT id FROM "IssueTicket" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    const r = await pool.query(`SELECT * FROM "IssueComment" WHERE "ticketId"=$1 ORDER BY "createdAt" ASC`, [params.id])
    return NextResponse.json({ comments: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = CreateSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    const d = parsed.data
    const own = await pool.query(`SELECT id FROM "IssueTicket" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(`INSERT INTO "IssueComment" (id,"organizationId","ticketId",author,body,"isInternal","createdAt") VALUES ($1,$2,$3,$4,$5,$6,NOW()) RETURNING *`, [id, s.organizationId, params.id, d.author, d.body, d.isInternal])
    await pool.query(`INSERT INTO "IssueActivity" (id,"organizationId","ticketId",action,actor,note,"createdAt") VALUES ($1,$2,$3,'COMMENTED',$4,$5,NOW())`, [require('crypto').randomUUID(), s.organizationId, params.id, d.author, d.isInternal ? 'Internal note' : 'Public comment'])
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'IssueComment', entityId: id }) } catch {}
    return NextResponse.json({ comment: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}