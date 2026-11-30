export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { sensorId, value, rawValue, paymentRef, costKes, recordedAt } = body || {}
    if (!sensorId || value === undefined) return NextResponse.json({ error: 'sensorId and value required' }, { status: 400 })
    const sen = await pool.query(`SELECT * FROM "TwinSensor" WHERE id=$1 AND "organizationId"=$2`, [sensorId, s.organizationId])
    if (sen.rows.length === 0) return NextResponse.json({ error: 'Sensor not found' }, { status: 404 })
    const sensor = sen.rows[0]
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "TwinReading" (id,"organizationId","sensorId",value,"rawValue",source,"paymentRef","costKes","recordedAt")
       VALUES ($1,$2,$3,$4,$5,'MANUAL',$6,$7,$8) RETURNING *`,
      [id, s.organizationId, sensorId, Number(value), rawValue || null, paymentRef || null,
       costKes ?? null, recordedAt || new Date()])
    await pool.query(`UPDATE "TwinSensor" SET "lastReadingAt"=NOW() WHERE id=$1`, [sensorId])
    // Threshold check → alert
    if (sensor.alertThreshold != null) {
      const v = Number(value)
      let breached = false, msg = ''
      if (sensor.minValue != null && v < Number(sensor.minValue)) { breached = true; msg = `Below min ${sensor.minValue}` }
      if (sensor.maxValue != null && v > Number(sensor.maxValue)) { breached = true; msg = `Above max ${sensor.maxValue}` }
      if (sensor.alertThreshold != null && Math.abs(v) > Math.abs(Number(sensor.alertThreshold))) { breached = true; msg = msg || `Threshold ${sensor.alertThreshold} exceeded` }
      if (breached) {
        await pool.query(
          `INSERT INTO "TwinAlert" (id,"organizationId","twinId","sensorId",severity,title,message,value,"createdAt")
           VALUES ($1,$2,$3,$4,'WARNING',$5,$6,$7,NOW())`,
          [require('crypto').randomUUID(), s.organizationId, sensor.twinId, sensorId,
           `Threshold alert: ${sensor.name}`, msg, v])
      }
    }
    return NextResponse.json({ reading: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[reading POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}