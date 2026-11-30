export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status')
    const assetType = sp.get('assetType')
    const q = sp.get('q')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))
    const where = ['"organizationId" = $1']
    const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (assetType) { params.push(assetType); where.push(`"assetType" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR description ILIKE $${params.length})`) }
    const count = await pool.query(`SELECT COUNT(*)::int AS total FROM "DigitalTwin" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rows = await pool.query(
      `SELECT t.*,
        (SELECT COUNT(*)::int FROM "TwinSensor" s WHERE s."twinId" = t.id) AS "sensorCount",
        (SELECT COUNT(*)::int FROM "TwinAlert" a WHERE a."twinId" = t.id AND a.acknowledged = false) AS "openAlerts",
        (SELECT COUNT(*)::int FROM "TwinSimulation" m WHERE m."twinId" = t.id) AS "simulationCount"
       FROM "DigitalTwin" t WHERE ${where.join(' AND ')}
       ORDER BY t."updatedAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ twins: rows.rows, total: count.rows[0].total })
  } catch (e: any) {
    console.error('[twins GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { name, description, assetType, location, metadata, baselineConfig } = body || {}
    if (!name || !name.trim()) return NextResponse.json({ error: 'name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "DigitalTwin"
       (id,"organizationId",name,description,"assetType",location,status,metadata,"baselineConfig","createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,'ACTIVE',$7::jsonb,$8::jsonb,$9,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, name.trim(), description || null, assetType || 'GENERAL', location || null,
       JSON.stringify(metadata || {}), JSON.stringify(baselineConfig || {}), s.userId])
    return NextResponse.json({ twin: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[twins POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}