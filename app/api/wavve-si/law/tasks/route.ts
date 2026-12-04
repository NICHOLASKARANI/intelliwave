export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  matterId: z.string().min(1),
  title: z.string().trim().min(1).max(300),
  description: z.string().max(2000).optional().nullable(),
  assignedTo: z.string().max(120).optional().nullable(),
  dueAt: z.string().datetime().optional().nullable(),
  priority: z.enum(['LOW','NORMAL','HIGH','URGENT']).default('NORMAL'),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const matterId = req.nextUrl.searchParams.get('matterId')
    const status = req.nextUrl.searchParams.get('status')
    const where = ['t."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (matterId) { params.push(matterId); where.push(`t."matterId" = $${params.length}`) }
    if (status) { params.push(status); where.push(`t.status = $${params.length}`) }
    const r = await pool.query(`SELECT t.*, m."matterNumber", m.title AS "matterTitle" FROM "LawTask" t LEFT JOIN "LawMatter" m ON m.id=t."matterId" WHERE ${where.join(' AND ')} ORDER BY t."dueAt" ASC NULLS LAST LIMIT 300`, params)
    return NextResponse.json({ tasks: r.rows })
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
    const own = await pool.query(`SELECT id FROM "LawMatter" WHERE id=$1 AND "organizationId"=$2`, [d.matterId, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Matter not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "LawTask" (id,"organizationId","matterId",title,description,"assignedTo","dueAt",status,priority,notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7::timestamp,'TODO',$8,$9,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.matterId, d.title, d.description || null, d.assignedTo || null, d.dueAt || null, d.priority, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'LawTask', entityId: id }) } catch {}
    return NextResponse.json({ task: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}