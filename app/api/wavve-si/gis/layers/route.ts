export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status'); const layerType = sp.get('layerType'); const q = sp.get('q')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))
    const where = ['"organizationId" = $1']; const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (layerType) { params.push(layerType); where.push(`"layerType" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR code ILIKE $${params.length})`) }
    const count = await pool.query(`SELECT COUNT(*)::int AS total FROM "GeoLayer" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rows = await pool.query(
      `SELECT l.*,
        (SELECT COUNT(*)::int FROM "GeoFeature" f WHERE f."layerId" = l.id) AS "featureCount",
        (SELECT COUNT(*)::int FROM "GeoDataset" d WHERE d."layerId" = l.id) AS "datasetCount",
        (SELECT COUNT(*)::int FROM "GeoAnalysisRun" r WHERE r."layerId" = l.id) AS "analysisCount"
       FROM "GeoLayer" l WHERE ${where.join(' AND ')}
       ORDER BY l."updatedAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ layers: rows.rows, total: count.rows[0].total })
  } catch (e: any) { console.error('[gis GET]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { code, name, description, geometryType, layerType, crs, metadata } = b || {}
    if (!code || !name) return NextResponse.json({ error: 'code and name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "GeoLayer"
       (id,"organizationId",code,name,description,"geometryType","layerType",crs,status,metadata,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE',$9::jsonb,$10,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, code.trim(), name.trim(), description || null,
       geometryType || 'POINT', layerType || 'GENERAL', crs || 'EPSG:4326',
       JSON.stringify(metadata || {}), s.userId])
    return NextResponse.json({ layer: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[gis POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}