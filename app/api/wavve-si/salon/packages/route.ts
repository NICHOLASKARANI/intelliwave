export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const CreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().max(500).optional().nullable(),
  priceKes: z.number().nonnegative(),
  validityDays: z.number().int().positive().max(730).default(90),
  items: z.array(z.object({ serviceId: z.string().min(1), quantity: z.number().int().positive().default(1) })).min(1),
})

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(
      `SELECT p.*,
        (SELECT COALESCE(json_agg(json_build_object('id',i.id,'serviceId',i."serviceId",'quantity',i.quantity,'serviceName',sv.name)),'[]'::json)
         FROM "SalonPackageItem" i LEFT JOIN "SalonService" sv ON sv.id=i."serviceId" WHERE i."packageId"=p.id) AS items
       FROM "SalonPackage" p WHERE p."organizationId"=$1 ORDER BY p."createdAt" DESC LIMIT 200`, [s.organizationId])
    return NextResponse.json({ packages: r.rows })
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
    // verify all services belong to org
    for (const it of d.items) {
      const own = await pool.query(`SELECT id FROM "SalonService" WHERE id=$1 AND "organizationId"=$2`, [it.serviceId, s.organizationId])
      if (own.rows.length === 0) return NextResponse.json({ error: `Service not found: ${it.serviceId}` }, { status: 404 })
    }
    const id = require('crypto').randomUUID()
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const r = await client.query(
        `INSERT INTO "SalonPackage" (id,"organizationId",name,description,"priceKes","validityDays","isActive","createdAt","updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,TRUE,NOW(),NOW()) RETURNING *`,
        [id, s.organizationId, d.name, d.description || null, d.priceKes, d.validityDays]
      )
      for (const it of d.items) {
        await client.query(`INSERT INTO "SalonPackageItem" (id,"organizationId","packageId","serviceId",quantity) VALUES ($1,$2,$3,$4,$5)`,
          [require('crypto').randomUUID(), s.organizationId, id, it.serviceId, it.quantity])
      }
      await client.query('COMMIT')
      try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'CREATE', entityType: 'SalonPackage', entityId: id }) } catch {}
      return NextResponse.json({ package: r.rows[0] }, { status: 201 })
    } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}