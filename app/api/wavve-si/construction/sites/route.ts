export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(1).max(200),
  address: z.string().max(500).optional().nullable(),
  siteManager: z.string().max(120).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const projectId = req.nextUrl.searchParams.get('projectId')
    const where = ['s."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (projectId) { params.push(projectId); where.push(`s."projectId" = $${params.length}`) }
    const r = await pool.query(
      `SELECT s.*, p.code AS "projectCode", p.name AS "projectName"
       FROM "ConstructionSite" s LEFT JOIN "ConstructionProject" p ON p.id=s."projectId"
       WHERE ${where.join(' AND ')} ORDER BY s.name LIMIT 200`, params)
    return NextResponse.json({ sites: r.rows })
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
      `INSERT INTO "ConstructionSite" (id,"organizationId","projectId",name,address,"siteManager",status,notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,'ACTIVE',$7,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.projectId, d.name, d.address || null, d.siteManager || null, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'ConstructionSite', entityId: id }) } catch {}
    return NextResponse.json({ site: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}