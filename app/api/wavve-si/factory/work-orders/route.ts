export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  productName: z.string().trim().min(1).max(200),
  quantity: z.number().int().positive(),
  machineId: z.string().optional().nullable(),
  priority: z.enum(['LOW','NORMAL','HIGH','URGENT']).default('NORMAL'),
  scheduledStart: z.string().datetime().optional().nullable(),
  scheduledEnd: z.string().datetime().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['w."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`w.status = $${params.length}`) }
    const r = await pool.query(`SELECT w.*, m.name AS "machineName", m.code AS "machineCode" FROM "FactoryWorkOrder" w LEFT JOIN "Machine" m ON m.id = w."machineId" WHERE ${where.join(' AND ')} ORDER BY w."createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ workOrders: r.rows })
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
    if (d.machineId) {
      const own = await pool.query(`SELECT id FROM "Machine" WHERE id=$1 AND "organizationId"=$2`, [d.machineId, s.organizationId])
      if (own.rows.length === 0) return NextResponse.json({ error: 'Machine not found' }, { status: 404 })
    }
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const seqRes = await pool.query(`SELECT COUNT(*)::int AS c FROM "FactoryWorkOrder" WHERE "organizationId"=$1 AND "orderNumber" LIKE $2`, [s.organizationId, `WO-${dateStr}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const orderNumber = `WO-${dateStr}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(`INSERT INTO "FactoryWorkOrder" (id,"organizationId","orderNumber","machineId","productName",quantity,status,priority,"scheduledStart","scheduledEnd",notes,"createdBy","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,$6,'PLANNED',$7,$8::timestamp,$9::timestamp,$10,$11,NOW(),NOW()) RETURNING *`, [id, s.organizationId, orderNumber, d.machineId || null, d.productName, d.quantity, d.priority, d.scheduledStart || null, d.scheduledEnd || null, d.notes || null, s.userId])
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'workorder.created', entityType: 'FactoryWorkOrder', entityId: id }) } catch {}
    return NextResponse.json({ workOrder: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}