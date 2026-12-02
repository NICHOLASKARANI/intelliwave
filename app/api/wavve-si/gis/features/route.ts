export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const layerId = req.nextUrl.searchParams.get('layerId')
  const county = req.nextUrl.searchParams.get('county')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (layerId) { params.push(layerId); where.push(`"layerId"=$${params.length}`) }
  if (county) { params.push(county); where.push(`county=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "GeoFeature" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 500`, params)
  return NextResponse.json({ features: r.rows })
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { layerId, name, geometry, bbox, centroidLng, centroidLat, areaSqKm, lengthKm, county, ward, constituency, metadata } = b || {}
    if (!layerId || !geometry) return NextResponse.json({ error: 'layerId and geometry required' }, { status: 400 })
    const layer = await pool.query(`SELECT id FROM "GeoLayer" WHERE id=$1 AND "organizationId"=$2`, [layerId, s.organizationId])
    if (layer.rows.length === 0) return NextResponse.json({ error: 'Layer not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "GeoFeature"
       (id,"organizationId","layerId",name,geometry,bbox,"centroidLng","centroidLat","areaSqKm","lengthKm",county,ward,constituency,status,metadata,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,'ACTIVE',$14::jsonb,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, layerId, name || null, JSON.stringify(geometry),
       bbox ? JSON.stringify(bbox) : null, centroidLng ?? null, centroidLat ?? null,
       areaSqKm ?? null, lengthKm ?? null, county || null, ward || null, constituency || null,
       JSON.stringify(metadata || {})])
    return NextResponse.json({ feature: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[gis feat POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}