export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const t = await pool.query(`SELECT * FROM "DigitalTwin" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (t.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const sensors = await pool.query(
      `SELECT s.*, (SELECT count(*)::int FROM "TwinReading" r WHERE r."sensorId" = s.id) AS "readingCount",
         (SELECT r.value FROM "TwinReading" r WHERE r."sensorId" = s.id ORDER BY r."recordedAt" DESC LIMIT 1) AS "lastValue"
       FROM "TwinSensor" s WHERE s."twinId"=$1 ORDER BY s."createdAt" ASC`, [params.id])
    const alerts = await pool.query(
      `SELECT * FROM "TwinAlert" WHERE "twinId"=$1 AND acknowledged=false ORDER BY "createdAt" DESC LIMIT 20`, [params.id])
    const sims = await pool.query(
      `SELECT * FROM "TwinSimulation" WHERE "twinId"=$1 ORDER BY "startedAt" DESC LIMIT 10`, [params.id])
    return NextResponse.json({ twin: t.rows[0], sensors: sensors.rows, alerts: alerts.rows, simulations: sims.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const sets: string[] = []; const vals: any[] = []
    for (const f of ['name','description','assetType','location','status']) {
      if (body[f] !== undefined) { vals.push(body[f]); sets.push(`"${f}" = $${vals.length}`) }
    }
    if (body.metadata !== undefined) { vals.push(JSON.stringify(body.metadata)); sets.push(`metadata = $${vals.length}::jsonb`) }
    if (body.baselineConfig !== undefined) { vals.push(JSON.stringify(body.baselineConfig)); sets.push(`"baselineConfig" = $${vals.length}::jsonb`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "DigitalTwin" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ twin: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "DigitalTwin" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}