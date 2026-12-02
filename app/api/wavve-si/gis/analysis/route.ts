export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const layerId = req.nextUrl.searchParams.get('layerId')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (layerId) { params.push(layerId); where.push(`"layerId"=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "GeoAnalysisRun" WHERE ${where.join(' AND ')} ORDER BY "startedAt" DESC LIMIT 200`, params)
  return NextResponse.json({ analyses: r.rows })
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { layerId, name, analysisType, params: aParams, costKes } = b || {}
    if (!layerId || !name || !analysisType) return NextResponse.json({ error: 'layerId, name, analysisType required' }, { status: 400 })
    const layer = await pool.query(`SELECT id FROM "GeoLayer" WHERE id=$1 AND "organizationId"=$2`, [layerId, s.organizationId])
    if (layer.rows.length === 0) return NextResponse.json({ error: 'Layer not found' }, { status: 404 })

    let result: any = {}
    if (analysisType === 'COUNT') {
      const c = await pool.query(`SELECT COUNT(*)::int AS c FROM "GeoFeature" WHERE "layerId"=$1`, [layerId])
      result = { featureCount: c.rows[0].c }
    } else if (analysisType === 'AREA_SUM') {
      const a = await pool.query(`SELECT COALESCE(SUM("areaSqKm"),0) AS sum FROM "GeoFeature" WHERE "layerId"=$1`, [layerId])
      result = { totalAreaSqKm: Number(a.rows[0].sum) }
    } else if (analysisType === 'BBOX') {
      const f = await pool.query(`SELECT bbox FROM "GeoFeature" WHERE "layerId"=$1 AND bbox IS NOT NULL LIMIT 500`, [layerId])
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
      for (const row of f.rows) {
        const bb = row.bbox
        if (!bb) continue
        minX = Math.min(minX, bb.minX); minY = Math.min(minY, bb.minY)
        maxX = Math.max(maxX, bb.maxX); maxY = Math.max(maxY, bb.maxY)
      }
      result = { minX, minY, maxX, maxY }
    } else {
      const c = await pool.query(`SELECT COUNT(*)::int AS c FROM "GeoFeature" WHERE "layerId"=$1`, [layerId])
      result = { featureCount: c.rows[0].c, note: 'CUSTOM analysis stub — computed feature count' }
    }

    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "GeoAnalysisRun"
       (id,"organizationId","layerId",name,"analysisType",params,result,status,"costKes","runBy","startedAt","completedAt")
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,'COMPLETED',$8,$9,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, layerId, name, analysisType, JSON.stringify(aParams || {}), JSON.stringify(result), costKes ?? null, s.userId])
    return NextResponse.json({ analysis: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[gis analysis]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}