export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(200),
  clientName: z.string().max(120).optional().nullable(),
  location: z.string().max(200).optional().nullable(),
  budgetKes: z.number().nonnegative().optional().nullable(),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const q = sp.get('q')
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR code ILIKE $${params.length} OR "clientName" ILIKE $${params.length})`) }
    const r = await pool.query(
      `SELECT p.*,
        (SELECT COUNT(*)::int FROM "ConstructionSite" s WHERE s."projectId"=p.id) AS "siteCount",
        (SELECT COUNT(*)::int FROM "ConstructionTask" t WHERE t."projectId"=p.id AND t.status<>'DONE') AS "openTasks",
        (SELECT COALESCE(SUM("totalKes"),0)::float FROM "ConstructionBoqItem" b WHERE b."projectId"=p.id) AS "boqTotal"
       FROM "ConstructionProject" p WHERE ${where.join(' AND ')} ORDER BY p."createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ projects: r.rows })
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
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "ConstructionProject" (id,"organizationId",code,name,"clientName",location,"budgetKes","startDate","endDate",status,description,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::timestamp,$9::timestamp,'PLANNING',$10,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.code, d.name, d.clientName || null, d.location || null,
       d.budgetKes ?? null, d.startDate || null, d.endDate || null, d.description || null]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'ConstructionProject', entityId: id }) } catch {}
    return NextResponse.json({ project: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    if (e?.code === '23505') return NextResponse.json({ error: 'Project code already exists' }, { status: 409 })
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}