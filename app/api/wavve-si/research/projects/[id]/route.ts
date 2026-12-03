export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const p = await pool.query(`SELECT * FROM "res_project" WHERE id = $1 AND "organizationId" = $2`, [params.id, session.organizationId])
    if (!p.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const samples = await pool.query(`SELECT * FROM "res_sample" WHERE "projectId" = $1 ORDER BY "collectedAt" DESC LIMIT 100`, [params.id])
    return NextResponse.json({ project: p.rows[0], samples: samples.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const allowed = ['code','title','description','principalInvestigator','fundingSource','budget','startDate','endDate','status','notes']
    const sets: string[] = []
    const vals: any[] = []
    for (const k of allowed) { if (b[k] !== undefined) { vals.push(b[k]); sets.push(`"${k}" = $${vals.length}`) } }
    if (!sets.length) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id, session.organizationId)
    const r = await pool.query(
      `UPDATE "res_project" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ project: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}