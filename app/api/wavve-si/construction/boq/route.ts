export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  projectId: z.string().min(1),
  itemCode: z.string().max(40).optional().nullable(),
  description: z.string().trim().min(1).max(500),
  category: z.enum(['MATERIAL','LABOR','EQUIPMENT','SUBCONTRACT','OTHER']).default('MATERIAL'),
  unit: z.string().trim().min(1).max(20).default('unit'),
  quantity: z.number().nonnegative(),
  rateKes: z.number().nonnegative(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const projectId = req.nextUrl.searchParams.get('projectId')
    const where = ['b."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (projectId) { params.push(projectId); where.push(`b."projectId" = $${params.length}`) }
    const r = await pool.query(`SELECT b.*, p.code AS "projectCode" FROM "ConstructionBoqItem" b LEFT JOIN "ConstructionProject" p ON p.id=b."projectId" WHERE ${where.join(' AND ')} ORDER BY b."createdAt" DESC LIMIT 500`, params)
    return NextResponse.json({ boqItems: r.rows })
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
    const total = Number(d.quantity) * Number(d.rateKes)
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "ConstructionBoqItem" (id,"organizationId","projectId","itemCode",description,category,unit,quantity,"rateKes","totalKes",notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.projectId, d.itemCode || null, d.description, d.category, d.unit, d.quantity, d.rateKes, total, d.notes || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'ConstructionBoqItem', entityId: id }) } catch {}
    return NextResponse.json({ boqItem: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}