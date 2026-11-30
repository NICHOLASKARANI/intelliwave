export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(
      `SELECT * FROM "WorkflowForm" WHERE id = $1 AND "organizationId" = $2`,
      [params.id, s.organizationId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ form: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { name, description, schema, status } = body || {}
    const sets: string[] = []; const vals: any[] = []
    if (name !== undefined) { vals.push(name); sets.push(`name = $${vals.length}`) }
    if (description !== undefined) { vals.push(description); sets.push(`description = $${vals.length}`) }
    if (schema !== undefined) { vals.push(JSON.stringify(schema)); sets.push(`schema = $${vals.length}::jsonb`) }
    if (status !== undefined) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(
      `UPDATE "WorkflowForm" SET ${sets.join(', ')}
       WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ form: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(
      `DELETE FROM "WorkflowForm" WHERE id = $1 AND "organizationId" = $2 RETURNING id`,
      [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}