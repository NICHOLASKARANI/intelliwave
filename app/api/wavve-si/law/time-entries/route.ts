export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  matterId: z.string().min(1),
  lawyer: z.string().trim().min(1).max(120),
  activity: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
  minutes: z.number().int().nonnegative().max(1440),
  hourlyRateKes: z.number().nonnegative(),
  billable: z.boolean().default(true),
  workedAt: z.string().datetime().optional().nullable(),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const matterId = sp.get('matterId')
    const billed = sp.get('invoiced')
    const where = ['t."organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (matterId) { params.push(matterId); where.push(`t."matterId" = $${params.length}`) }
    if (billed === 'true' || billed === 'false') { params.push(billed === 'true'); where.push(`t.invoiced = $${params.length}`) }
    const r = await pool.query(`SELECT t.*, m."matterNumber", m.title AS "matterTitle" FROM "LawTimeEntry" t LEFT JOIN "LawMatter" m ON m.id=t."matterId" WHERE ${where.join(' AND ')} ORDER BY t."workedAt" DESC LIMIT 300`, params)
    return NextResponse.json({ timeEntries: r.rows })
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
    const own = await pool.query(`SELECT id FROM "LawMatter" WHERE id=$1 AND "organizationId"=$2`, [d.matterId, s.organizationId])
    if (own.rows.length === 0) return NextResponse.json({ error: 'Matter not found' }, { status: 404 })
    const amount = (Number(d.minutes) / 60) * Number(d.hourlyRateKes)
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "LawTimeEntry" (id,"organizationId","matterId",lawyer,activity,description,minutes,"hourlyRateKes","amountKes",billable,"workedAt",invoiced,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::timestamp,FALSE,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, d.matterId, d.lawyer, d.activity, d.description || null, d.minutes, d.hourlyRateKes, amount, d.billable, d.workedAt || new Date().toISOString()]
    )
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'LawTimeEntry', entityId: id }) } catch {}
    return NextResponse.json({ timeEntry: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}