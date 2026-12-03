export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  projectId: z.string().min(1),
  siteId: z.string().optional().nullable(),
  title: z.string().trim().min(1).max(200),
  type: z.enum(['ROUTINE','SAFETY','QUALITY','HANDOVER','REGULATORY']).default('ROUTINE'),
  inspectedBy: z.string().max(120).optional().nullable(),
  inspectedAt: z.string().datetime().optional().nullable(),
  result: z.enum(['PENDING','PASSED','FAILED','CONDITIONAL']).default('PENDING'),
  findings: z.string().max(3000).optional().nullable(),
  photoUrls: z.array(z.string()).optional(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const projectId = sp.get('projectId')
    const result = sp.get('result')
    const where = ['i."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (projectId) { params.push(projectId); where.push(`i."projectId" = $${params.length}`) }
    if (result) { params.push(result); where.push(`i.result = $${params.length}`) }
    const r = await pool.query(`SELECT i.*, p.code AS "projectCode", s.name AS "siteName" FROM "ConstructionInspection" i LEFT JOIN "ConstructionProject" p ON p.id=i."projectId" LEFT JOIN "ConstructionSite" s ON s.id=i."siteId" WHERE ${where.join(' AND ')} ORDER BY i."inspectedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ inspections: r.rows })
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
    const photoUrls = d.photoUrls || []
    const r = await pool.query(
      `INSERT INTO "ConstructionInspection" (id,"organizationId","projectId","siteId",title,type,"inspectedBy","inspectedAt",result,findings,"photoUrls","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::timestamp,$9,$10,$11::text[],NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.projectId, d.siteId || null, d.title, d.type, d.inspectedBy || null,
       d.inspectedAt || new Date().toISOString(), d.result, d.findings || null, photoUrls]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'ConstructionInspection', entityId: id }) } catch {}
    return NextResponse.json({ inspection: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}