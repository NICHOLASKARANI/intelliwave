export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

// Bulk GeoJSON import — body: { layerId, geojson: FeatureCollection, tagCounty?, tagWard? }
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { layerId, geojson, tagCounty, tagWard } = b || {}
    if (!layerId || !geojson || geojson.type !== 'FeatureCollection' || !Array.isArray(geojson.features)) {
      return NextResponse.json({ error: 'layerId and geojson FeatureCollection required' }, { status: 400 })
    }
    const layer = await pool.query(`SELECT id FROM "GeoLayer" WHERE id=$1 AND "organizationId"=$2`, [layerId, s.organizationId])
    if (layer.rows.length === 0) return NextResponse.json({ error: 'Layer not found' }, { status: 404 })

    const importId = require('crypto').randomUUID()
    await pool.query(
      `INSERT INTO "GeoImport" (id,"organizationId","layerId",format,status,"startedAt","featuresRead") VALUES ($1,$2,$3,'GEOJSON','RUNNING',NOW(),$4)`,
      [importId, s.organizationId, layerId, geojson.features.length])

    let created = 0, failed = 0
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      for (const feat of geojson.features) {
        if (!feat.geometry) { failed++; continue }
        try {
          const props = feat.properties || {}
          const county = tagCounty || props.county || null
          const ward = tagWard || props.ward || null
          const fname = props.name || props.NAME || props.Name || null
          await client.query(
            `INSERT INTO "GeoFeature"
             (id,"organizationId","layerId",name,geometry,county,ward,status,metadata,"createdAt","updatedAt")
             VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,'ACTIVE',$8::jsonb,NOW(),NOW())`,
            [require('crypto').randomUUID(), s.organizationId, layerId, fname,
             JSON.stringify(feat.geometry), county, ward, JSON.stringify(props)])
          created++
        } catch { failed++ }
      }
      await client.query('COMMIT')
    } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }

    await pool.query(
      `UPDATE "GeoImport" SET status='COMPLETED', "featuresCreated"=$2, "featuresFailed"=$3, "completedAt"=NOW() WHERE id=$1`,
      [importId, created, failed])

    return NextResponse.json({ importId, created, failed })
  } catch (e: any) { console.error('[gis import]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}