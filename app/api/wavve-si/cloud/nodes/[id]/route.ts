export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const n = await pool.query(`SELECT * FROM "ComputeNode" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (n.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const storage = await pool.query(`SELECT * FROM "StorageVolume" WHERE "nodeId"=$1 ORDER BY "createdAt" DESC`, [params.id])
    const networks = await pool.query(`SELECT * FROM "NetworkSegment" WHERE "nodeId"=$1`, [params.id])
    const metrics = await pool.query(`SELECT * FROM "CapacityMetric" WHERE "nodeId"=$1 ORDER BY "recordedAt" DESC LIMIT 100`, [params.id])
    const incidents = await pool.query(`SELECT * FROM "IncidentRecord" WHERE "nodeId"=$1 ORDER BY "detectedAt" DESC LIMIT 20`, [params.id])
    return NextResponse.json({ node: n.rows[0], storage: storage.rows, networks: networks.rows, metrics: metrics.rows, incidents: incidents.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const sets: string[] = []; const vals: any[] = []
    for (const f of ['name','description','provider','region','instanceType','ipAddress','status']) {
      if (b[f] !== undefined) { vals.push(b[f]); sets.push(`"${f}" = $${vals.length}`) }
    }
    for (const f of ['cpuCores','memoryGb','diskGb','costKesMonth']) {
      if (b[f] !== undefined) { vals.push(b[f]); sets.push(`"${f}" = $${vals.length}`) }
    }
    if (b.tags !== undefined) { vals.push(Array.isArray(b.tags) ? b.tags : []); sets.push(`tags = $${vals.length}::text[]`) }
    if (b.metadata !== undefined) { vals.push(JSON.stringify(b.metadata)); sets.push(`metadata = $${vals.length}::jsonb`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "ComputeNode" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ node: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "ComputeNode" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}