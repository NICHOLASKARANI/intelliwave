export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(
      `SELECT s.*, (SELECT count(*)::int FROM "TwinReading" rd WHERE rd."sensorId" = s.id) AS "readingCount"
       FROM "TwinSensor" s WHERE s."twinId"=$1 AND s."organizationId"=$2 ORDER BY s."createdAt" ASC`,
      [params.id, s.organizationId])
    return NextResponse.json({ sensors: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { name, sensorType, unit, minValue, maxValue, alertThreshold, metadata } = body || {}
    if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 })
    const twin = await pool.query(`SELECT id FROM "DigitalTwin" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (twin.rows.length === 0) return NextResponse.json({ error: 'Twin not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const ingestToken = require('crypto').randomBytes(24).toString('hex')
    const r = await pool.query(
      `INSERT INTO "TwinSensor"
       (id,"organizationId","twinId",name,"sensorType",unit,"minValue","maxValue","alertThreshold","ingestToken",status,metadata,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'ACTIVE',$11::jsonb,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, params.id, name, sensorType || 'NUMERIC', unit || null,
       minValue ?? null, maxValue ?? null, alertThreshold ?? null, ingestToken,
       JSON.stringify(metadata || {})])
    return NextResponse.json({ sensor: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[sensor POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}