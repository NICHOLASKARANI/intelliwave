export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  machineId: z.string().min(1),
  severity: z.enum(['INFO','WARNING','CRITICAL']).default('WARNING'),
  title: z.string().trim().min(1).max(200),
  message: z.string().max(1000).optional().nullable(),
  predictedFailureAt: z.string().datetime().optional().nullable(),
})
const AckSchema = z.object({ id: z.string().min(1) })

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const ack = req.nextUrl.searchParams.get('acknowledged')
    const where = ['a."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (ack === 'true' || ack === 'false') { params.push(ack === 'true'); where.push(`a.acknowledged = $${params.length}`) }
    const r = await pool.query(`SELECT a.*, m.name AS "machineName", m.code AS "machineCode" FROM "MaintenanceAlert" a LEFT JOIN "Machine" m ON m.id = a."machineId" WHERE ${where.join(' AND ')} ORDER BY a."createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ alerts: r.rows })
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
    const own = await pool.query(`SELECT id FROM "Machine" WHERE id=$1 AND "organizationId"=$2`, [d.machineId, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Machine not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(`INSERT INTO "MaintenanceAlert" (id,"organizationId","machineId",severity,title,message,"predictedFailureAt","createdAt") VALUES ($1,$2,$3,$4,$5,$6,$7::timestamp,NOW()) RETURNING *`, [id, s.organizationId, d.machineId, d.severity, d.title, d.message || null, d.predictedFailureAt || null])
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'alert.created', entityType: 'MaintenanceAlert', entityId: id }) } catch {}
    return NextResponse.json({ alert: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = AckSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'id required' }, { status: 400 })
    const r = await pool.query(`UPDATE "MaintenanceAlert" SET acknowledged=TRUE,"acknowledgedAt"=NOW(),"acknowledgedBy"=$1 WHERE id=$2 AND "organizationId"=$3 RETURNING *`, [s.userId, parsed.data.id, s.organizationId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'alert.acknowledged', entityType: 'MaintenanceAlert', entityId: parsed.data.id }) } catch {}
    return NextResponse.json({ alert: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}