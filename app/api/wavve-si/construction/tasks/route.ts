export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  projectId: z.string().min(1),
  scheduleId: z.string().optional().nullable(),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
  subcontractorId: z.string().optional().nullable(),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  priority: z.enum(['LOW','NORMAL','HIGH','URGENT']).default('NORMAL'),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const projectId = sp.get('projectId')
    const status = sp.get('status')
    const where = ['t."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (projectId) { params.push(projectId); where.push(`t."projectId" = $${params.length}`) }
    if (status) { params.push(status); where.push(`t.status = $${params.length}`) }
    const r = await pool.query(
      `SELECT t.*, p.code AS "projectCode", sc.name AS "scheduleName", sub.name AS "subcontractorName"
       FROM "ConstructionTask" t
       LEFT JOIN "ConstructionProject" p ON p.id=t."projectId"
       LEFT JOIN "ConstructionSchedule" sc ON sc.id=t."scheduleId"
       LEFT JOIN "ConstructionSubcontractor" sub ON sub.id=t."subcontractorId"
       WHERE ${where.join(' AND ')} ORDER BY t."createdAt" DESC LIMIT 300`, params)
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
    const own = await pool.query(`SELECT id FROM "ConstructionProject" WHERE id=$1 AND "organizationId"=$2`, [d.projectId, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "ConstructionTask" (id,"organizationId","projectId","scheduleId",title,description,"subcontractorId","startDate","endDate",progress,status,priority,notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::timestamp,$9::timestamp,0,'TODO',$10,$11,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.projectId, d.scheduleId || null, d.title, d.description || null,
       d.subcontractorId || null, d.startDate || null, d.endDate || null, d.priority, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'ConstructionTask', entityId: id }) } catch {}
    return NextResponse.json({ task: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}