export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const deviceId = req.nextUrl.searchParams.get('deviceId')
    const metricKey = req.nextUrl.searchParams.get('metricKey')
    const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
    if (deviceId) { params.push(deviceId); where.push(`"deviceId"=$${params.length}`) }
    if (metricKey) { params.push(metricKey); where.push(`"metricKey"=$${params.length}`) }
    const r = await pool.query(`SELECT * FROM "DeviceTelemetry" WHERE ${where.join(' AND ')} ORDER BY "recordedAt" DESC LIMIT 500`, params)
    return NextResponse.json({ telemetry: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { deviceId, metricKey, value, unit, paymentRef, costKes } = body || {}
    if (!deviceId || !metricKey || value === undefined) return NextResponse.json({ error: 'deviceId, metricKey, value required' }, { status: 400 })
    const dv = await pool.query(`SELECT * FROM "IotDevice" WHERE id=$1 AND "organizationId"=$2`, [deviceId, s.organizationId])
    if (dv.rows.length === 0) return NextResponse.json({ error: 'Device not found' }, { status: 404 })
    const device = dv.rows[0]
    // Auto compute costKes if not provided but tariff present
    let effectiveCostKes = costKes ?? null
    if (effectiveCostKes === null && device.tariffKesPerKwh != null && (metricKey === 'kwh' || metricKey === 'm3')) {
      effectiveCostKes = Number(value) * Number(device.tariffKesPerKwh)
    }
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "DeviceTelemetry" (id,"organizationId","deviceId","metricKey",value,unit,source,"paymentRef","costKes","recordedAt")
       VALUES ($1,$2,$3,$4,$5,$6,'MANUAL',$7,$8,NOW()) RETURNING *`,
      [id, s.organizationId, deviceId, metricKey, Number(value), unit || null, paymentRef || null, effectiveCostKes])
    await pool.query(`UPDATE "IotDevice" SET "lastSeenAt"=NOW() WHERE id=$1`, [deviceId])
    return NextResponse.json({ telemetry: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[telemetry POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}