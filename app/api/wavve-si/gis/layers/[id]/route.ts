export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const l = await pool.query(`SELECT * FROM "GeoLayer" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (l.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const features = await pool.query(`SELECT * FROM "GeoFeature" WHERE "layerId"=$1 ORDER BY "createdAt" DESC LIMIT 500`, [params.id])
    const datasets = await pool.query(`SELECT * FROM "GeoDataset" WHERE "layerId"=$1 ORDER BY "createdAt" DESC LIMIT 20`, [params.id])
    const analyses = await pool.query(`SELECT * FROM "GeoAnalysisRun" WHERE "layerId"=$1 ORDER BY "startedAt" DESC LIMIT 20`, [params.id])
    return NextResponse.json({ layer: l.rows[0], features: features.rows, datasets: datasets.rows, analyses: analyses.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const sets: string[] = []; const vals: any[] = []
    for (const f of ['name','description','geometryType','layerType','crs','status']) {
      if (b[f] !== undefined) { vals.push(b[f]); sets.push(`"${f}" = $${vals.length}`) }
    }
    if (b.metadata !== undefined) { vals.push(JSON.stringify(b.metadata)); sets.push(`metadata = $${vals.length}::jsonb`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "GeoLayer" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ layer: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "GeoLayer" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}