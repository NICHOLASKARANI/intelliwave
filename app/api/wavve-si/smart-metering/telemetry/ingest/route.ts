export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'

// Public token-auth endpoint for IoT devices.
// Header: x-ingest-token: <device.ingestToken>
// Body: { metricKey, value, unit?, paymentRef?, costKes? }
export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get('x-ingest-token') || ''
    if (!token || token.length < 32) return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    const body = await req.json()
    const { metricKey, value, unit, paymentRef, costKes } = body || {}
    if (!metricKey || value === undefined) return NextResponse.json({ error: 'metricKey and value required' }, { status: 400 })
    const dv = await pool.query(`SELECT * FROM "IotDevice" WHERE "ingestToken"=$1 AND status='ACTIVE'`, [token])
    if (dv.rows.length === 0) return NextResponse.json({ error: 'Unknown token' }, { status: 401 })
    const device = dv.rows[0]
    let effectiveCostKes = costKes ?? null
    if (effectiveCostKes === null && device.tariffKesPerKwh != null && (metricKey === 'kwh' || metricKey === 'm3')) {
      effectiveCostKes = Number(value) * Number(device.tariffKesPerKwh)
    }
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "DeviceTelemetry" (id,"organizationId","deviceId","metricKey",value,unit,source,"paymentRef","costKes","recordedAt")
       VALUES ($1,$2,$3,$4,$5,$6,'API',$7,$8,NOW()) RETURNING *`,
      [id, device.organizationId, device.id, metricKey, Number(value), unit || null, paymentRef || null, effectiveCostKes])
    await pool.query(`UPDATE "IotDevice" SET "lastSeenAt"=NOW() WHERE id=$1`, [device.id])
    return NextResponse.json({ telemetry: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[ingest]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}