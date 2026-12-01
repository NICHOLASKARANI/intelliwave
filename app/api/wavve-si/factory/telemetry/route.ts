export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const IngestSchema = z.object({
  machineId: z.string().min(1),
  metric: z.string().trim().min(1).max(50),
  value: z.number(),
  unit: z.string().max(20).optional().nullable(),
  status: z.enum(['OK','WARNING','CRITICAL']).default('OK'),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const machineId = sp.get('machineId')
    const metric = sp.get('metric')
    const limit = Math.min(500, Math.max(1, parseInt(sp.get('limit') || '200', 10)))
    const where = ['t."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (machineId) { params.push(machineId); where.push(`t."machineId" = $${params.length}`) }
    if (metric) { params.push(metric); where.push(`t.metric = $${params.length}`) }
    params.push(limit)
    const r = await pool.query(`SELECT t.*, m.name AS "machineName", m.code AS "machineCode" FROM "TelemetryReading" t LEFT JOIN "Machine" m ON m.id = t."machineId" WHERE ${where.join(' AND ')} ORDER BY t."recordedAt" DESC LIMIT $${params.length}`, params)
    return NextResponse.json({ readings: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = IngestSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    const d = parsed.data
    const own = await pool.query(`SELECT id FROM "Machine" WHERE id=$1 AND "organizationId"=$2`, [d.machineId, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Machine not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(`INSERT INTO "TelemetryReading" (id,"organizationId","machineId",metric,value,unit,status,"recordedAt") VALUES ($1,$2,$3,$4,$5,$6,$7,NOW()) RETURNING *`, [id, s.organizationId, d.machineId, d.metric, d.value, d.unit || null, d.status])
    return NextResponse.json({ reading: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}