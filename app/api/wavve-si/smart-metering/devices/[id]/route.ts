export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const d = await pool.query(`SELECT * FROM "IotDevice" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (d.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const telemetry = await pool.query(
      `SELECT * FROM "DeviceTelemetry" WHERE "deviceId"=$1 ORDER BY "recordedAt" DESC LIMIT 100`, [params.id])
    const alerts = await pool.query(
      `SELECT * FROM "DeviceAlert" WHERE "deviceId"=$1 AND acknowledged=false ORDER BY "createdAt" DESC LIMIT 20`, [params.id])
    const commands = await pool.query(
      `SELECT * FROM "DeviceCommand" WHERE "deviceId"=$1 ORDER BY "issuedAt" DESC LIMIT 20`, [params.id])
    return NextResponse.json({ device: d.rows[0], telemetry: telemetry.rows, alerts: alerts.rows, commands: commands.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const sets: string[] = []; const vals: any[] = []
    for (const f of ['name','serialNumber','deviceType','protocol','location','status','groupId','meterNumber','firmwareId']) {
      if (body[f] !== undefined) { vals.push(body[f]); sets.push(`"${f}" = $${vals.length}`) }
    }
    if (body.tariffKesPerKwh !== undefined) { vals.push(body.tariffKesPerKwh); sets.push(`"tariffKesPerKwh" = $${vals.length}`) }
    if (body.metadata !== undefined) { vals.push(JSON.stringify(body.metadata)); sets.push(`metadata = $${vals.length}::jsonb`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "IotDevice" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ device: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "IotDevice" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}