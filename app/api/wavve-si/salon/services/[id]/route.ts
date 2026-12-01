export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
import { writeAuditAsync } from '@/lib/wavecore/audit'

const PatchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  category: z.enum(['HAIR','SPA','NAILS','MASSAGE','FACIAL','MAKEUP','OTHER']).optional(),
  description: z.string().max(500).nullable().optional(),
  durationMinutes: z.number().int().positive().max(600).optional(),
  priceKes: z.number().nonnegative().optional(),
  isActive: z.boolean().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`SELECT * FROM "SalonService" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ service: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json().catch(() => ({}))
    const parsed = PatchSchema.safeParse(body)
    if (!parsed.success) return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten() }, { status: 400 })
    const d = parsed.data
    const sets: string[] = []
    const vals: any[] = []
    for (const k of ['name','category','description','durationMinutes','priceKes','isActive'] as const) {
      if (d[k] !== undefined) { vals.push(d[k]); sets.push(`"${k}" = $${vals.length}`) }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "SalonService" SET ${sets.join(', ')} WHERE id=$${vals.length-1} AND "organizationId"=$${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'UPDATE', entityType: 'SalonService', entityId: params.id, changes: d }) } catch {}
    return NextResponse.json({ service: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const used = await pool.query(`SELECT COUNT(*)::int AS c FROM "SalonAppointment" WHERE "serviceId"=$1 AND status IN ('BOOKED','CONFIRMED','IN_PROGRESS')`, [params.id])
    if (used.rows[0].c > 0) return NextResponse.json({ error: 'Cannot delete: active appointments use this service' }, { status: 409 })
    const r = await pool.query(`DELETE FROM "SalonService" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    try { await writeAuditAsync({ organizationId: s.organizationId, userId: s.userId, action: 'DELETE', entityType: 'SalonService', entityId: params.id }) } catch {}
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}