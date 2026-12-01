export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  machineId: z.string().min(1),
  type: z.enum(['PREVENTIVE','CORRECTIVE','PREDICTIVE','INSPECTION']).default('PREVENTIVE'),
  description: z.string().trim().min(1).max(500),
  technician: z.string().trim().max(120).optional().nullable(),
  cost: z.number().nonnegative().optional().nullable(),
  downtimeMinutes: z.number().int().nonnegative().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const machineId = req.nextUrl.searchParams.get('machineId')
    const where = ['l."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (machineId) { params.push(machineId); where.push(`l."machineId" = $${params.length}`) }
    const r = await pool.query(`SELECT l.*, m.name AS "machineName", m.code AS "machineCode" FROM "MaintenanceLog" l LEFT JOIN "Machine" m ON m.id = l."machineId" WHERE ${where.join(' AND ')} ORDER BY l."performedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ logs: r.rows })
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
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const r = await client.query(`INSERT INTO "MaintenanceLog" (id,"organizationId","machineId",type,description,technician,cost,"downtimeMinutes",notes,"performedAt","createdAt") VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW(),NOW()) RETURNING *`, [id, s.organizationId, d.machineId, d.type, d.description, d.technician || null, d.cost ?? null, d.downtimeMinutes ?? null, d.notes || null])
      await client.query(`UPDATE "Machine" SET "lastMaintenanceAt"=NOW(),"healthScore"=LEAST(100,"healthScore"+10),"updatedAt"=NOW() WHERE id=$1 AND "organizationId"=$2`, [d.machineId, s.organizationId])
      await client.query('COMMIT')
      try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'maintenance.logged', entityType: 'MaintenanceLog', entityId: id }) } catch {}
      return NextResponse.json({ log: r.rows[0] }, { status: 201 })
    } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}