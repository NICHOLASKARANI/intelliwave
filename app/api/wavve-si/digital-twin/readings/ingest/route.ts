export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'

// Public token-auth ingestion endpoint for IoT devices (no session required).
// Header: x-ingest-token: <sensor.ingestToken>
// Body: { value: number, rawValue?: string, paymentRef?: string, costKes?: number }
export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('x-ingest-token') || ''
    if (!token || token.length < 32) return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    const body = await req.json()
    const { value, rawValue, paymentRef, costKes } = body || {}
    if (value === undefined) return NextResponse.json({ error: 'value required' }, { status: 400 })
    const sen = await pool.query(`SELECT * FROM "TwinSensor" WHERE "ingestToken"=$1`, [token])
    if (sen.rows.length === 0) return NextResponse.json({ error: 'Unknown token' }, { status: 401 })
    const sensor = sen.rows[0]
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "TwinReading" (id,"organizationId","sensorId",value,"rawValue",source,"paymentRef","costKes","recordedAt")
       VALUES ($1,$2,$3,$4,$5,'API',$6,$7,NOW()) RETURNING *`,
      [id, sensor.organizationId, sensor.id, Number(value), rawValue || null, paymentRef || null, costKes ?? null])
    await pool.query(`UPDATE "TwinSensor" SET "lastReadingAt"=NOW() WHERE id=$1`, [sensor.id])
    if (sensor.alertThreshold != null && Math.abs(Number(value)) > Math.abs(Number(sensor.alertThreshold))) {
      await pool.query(
        `INSERT INTO "TwinAlert" (id,"organizationId","twinId","sensorId",severity,title,message,value,"createdAt")
         VALUES ($1,$2,$3,$4,'WARNING',$5,$6,$7,NOW())`,
        [require('crypto').randomUUID(), sensor.organizationId, sensor.twinId, sensor.id,
         `Threshold alert: ${sensor.name}`, `Threshold ${sensor.alertThreshold} exceeded`, Number(value)])
    }
    return NextResponse.json({ reading: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[ingest]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}