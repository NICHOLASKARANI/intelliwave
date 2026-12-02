export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const it = await pool.query(`SELECT * FROM "plm_item" WHERE id = $1 AND "organizationId" = $2`, [params.id, session.organizationId])
    if (!it.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const [revs, specs, ecrs, tests] = await Promise.all([
      pool.query(`SELECT * FROM "plm_revision" WHERE "itemId" = $1 ORDER BY "revisionDate" DESC`, [params.id]),
      pool.query(`SELECT * FROM "plm_specification" WHERE "itemId" = $1 ORDER BY name`, [params.id]),
      pool.query(`SELECT * FROM "plm_ecr" WHERE "itemId" = $1 ORDER BY "createdAt" DESC`, [params.id]),
      pool.query(`SELECT * FROM "plm_quality_test" WHERE "itemId" = $1 ORDER BY "createdAt" DESC`, [params.id]),
    ])
    return NextResponse.json({
      item: it.rows[0],
      revisions: revs.rows,
      specifications: specs.rows,
      ecrs: ecrs.rows,
      qualityTests: tests.rows,
    })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const allowed = ['name','internalCode','description','category','lifecycleStage','status','owner','notes','productId']
    const sets: string[] = []
    const vals: any[] = []
    for (const k of allowed) { if (b[k] !== undefined) { vals.push(b[k]); sets.push(`"${k}" = $${vals.length}`) } }
    if (!sets.length) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id, session.organizationId)
    const r = await pool.query(
      `UPDATE "plm_item" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ item: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}