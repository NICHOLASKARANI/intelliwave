export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const deviceId = req.nextUrl.searchParams.get('deviceId')
    const status = req.nextUrl.searchParams.get('status')
    const where = ['c."organizationId"=$1']; const params: any[] = [s.organizationId]
    if (deviceId) { params.push(deviceId); where.push(`c."deviceId"=$${params.length}`) }
    if (status) { params.push(status); where.push(`c.status=$${params.length}`) }
    const r = await pool.query(
      `SELECT c.*, d.name AS "deviceName", d."serialNumber" FROM "DeviceCommand" c
       LEFT JOIN "IotDevice" d ON d.id = c."deviceId"
       WHERE ${where.join(' AND ')} ORDER BY c."issuedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ commands: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { deviceId, commandType, payload } = body || {}
    if (!deviceId || !commandType) return NextResponse.json({ error: 'deviceId and commandType required' }, { status: 400 })
    const dv = await pool.query(`SELECT id FROM "IotDevice" WHERE id=$1 AND "organizationId"=$2`, [deviceId, s.organizationId])
    if (dv.rows.length === 0) return NextResponse.json({ error: 'Device not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "DeviceCommand" (id,"organizationId","deviceId","commandType",payload,status,"issuedBy","issuedAt")
       VALUES ($1,$2,$3,$4,$5::jsonb,'PENDING',$6,NOW()) RETURNING *`,
      [id, s.organizationId, deviceId, commandType, JSON.stringify(payload || {}), s.userId])
    return NextResponse.json({ command: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { id, status, failureReason } = body || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    if (!['SENT','ACKED','FAILED','CANCELLED'].includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    const sets: string[] = [`status = $3`]; const vals: any[] = [id, s.organizationId, status]
    if (status === 'ACKED') { sets.push(`"ackedAt" = NOW()`) }
    if (failureReason) { vals.push(failureReason); sets.push(`"failureReason" = $${vals.length}`) }
    const r = await pool.query(
      `UPDATE "DeviceCommand" SET ${sets.join(', ')} WHERE id=$1 AND "organizationId"=$2 RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ command: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}