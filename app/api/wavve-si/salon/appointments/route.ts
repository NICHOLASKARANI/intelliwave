export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  clientId: z.string().min(1),
  staffId: z.string().optional().nullable(),
  serviceId: z.string().min(1),
  startAt: z.string().datetime(),
  notes: z.string().max(1000).optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const from = sp.get('from')
    const to = sp.get('to')
    const where = ['a."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`a.status = $${params.length}`) }
    if (from) { params.push(from); where.push(`a."startAt" >= $${params.length}::timestamp`) }
    if (to) { params.push(to); where.push(`a."startAt" <= $${params.length}::timestamp`) }
    const r = await pool.query(
      `SELECT a.*, c.name AS "clientName", c.phone AS "clientPhone", st.name AS "staffName", sv.name AS "serviceName", sv.category AS "serviceCategory"
       FROM "SalonAppointment" a
       LEFT JOIN "SalonClient" c ON c.id = a."clientId"
       LEFT JOIN "SalonStaff" st ON st.id = a."staffId"
       LEFT JOIN "SalonService" sv ON sv.id = a."serviceId"
       WHERE ${where.join(' AND ')}
       ORDER BY a."startAt" DESC LIMIT 300`, params)
    return NextResponse.json({ appointments: r.rows })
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

    // Verify client + service belong to org
    const client = await pool.query(`SELECT id FROM "SalonClient" WHERE id=$1 AND "organizationId"=$2`, [d.clientId, s.organizationId])
    if (client.rows.length === 0) return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    const svc = await pool.query(`SELECT id, "durationMinutes", "priceKes" FROM "SalonService" WHERE id=$1 AND "organizationId"=$2`, [d.serviceId, s.organizationId])
    if (svc.rows.length === 0) return NextResponse.json({ error: 'Service not found' }, { status: 404 })
    if (d.staffId) {
      const st = await pool.query(`SELECT id FROM "SalonStaff" WHERE id=$1 AND "organizationId"=$2`, [d.staffId, s.organizationId])
      if (st.rows.length === 0) return NextResponse.json({ error: 'Staff not found' }, { status: 404 })
    }

    const start = new Date(d.startAt)
    const end = new Date(start.getTime() + Number(svc.rows[0].durationMinutes) * 60000)
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "SalonAppointment" (id,"organizationId","clientId","staffId","serviceId","startAt","endAt",status,"priceKes",notes,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6::timestamp,$7::timestamp,'BOOKED',$8,$9,$10,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.clientId, d.staffId || null, d.serviceId, start.toISOString(), end.toISOString(), svc.rows[0].priceKes, d.notes || null, s.userId]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'SalonAppointment', entityId: id }) } catch {}
    return NextResponse.json({ appointment: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}