export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(1).max(200),
  trade: z.enum(['ELECTRICAL','PLUMBING','MASONRY','CARPENTRY','STEEL','PAINTING','HVAC','GENERAL']).default('GENERAL'),
  contactName: z.string().max(120).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('').transform(() => null)),
  contractKes: z.number().nonnegative().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const projectId = req.nextUrl.searchParams.get('projectId')
    const where = ['sc."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (projectId) { params.push(projectId); where.push(`sc."projectId" = $${params.length}`) }
    const r = await pool.query(`SELECT sc.*, p.code AS "projectCode" FROM "ConstructionSubcontractor" sc LEFT JOIN "ConstructionProject" p ON p.id=sc."projectId" WHERE ${where.join(' AND ')} ORDER BY sc.name LIMIT 300`, params)
    return NextResponse.json({ subcontractors: r.rows })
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
    const own = await pool.query(`SELECT id FROM "ConstructionProject" WHERE id=$1 AND "organizationId"=$2`, [d.projectId, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "ConstructionSubcontractor" (id,"organizationId","projectId",name,trade,"contactName",phone,email,"contractKes",status,notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'ACTIVE',$10,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.projectId, d.name, d.trade, d.contactName || null, d.phone || null, d.email || null, d.contractKes ?? null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'ConstructionSubcontractor', entityId: id }) } catch {}
    return NextResponse.json({ subcontractor: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}