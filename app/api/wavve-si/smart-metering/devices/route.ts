export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status'); const deviceType = sp.get('deviceType'); const q = sp.get('q')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))
    const where = ['"organizationId" = $1']; const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (deviceType) { params.push(deviceType); where.push(`"deviceType" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR "serialNumber" ILIKE $${params.length} OR "meterNumber" ILIKE $${params.length})`) }
    const count = await pool.query(`SELECT COUNT(*)::int AS total FROM "IotDevice" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rows = await pool.query(
      `SELECT d.*,
        (SELECT COUNT(*)::int FROM "DeviceTelemetry" t WHERE t."deviceId" = d.id) AS "telemetryCount",
        (SELECT COUNT(*)::int FROM "DeviceAlert" a WHERE a."deviceId" = d.id AND a.acknowledged=false) AS "openAlerts",
        (SELECT COUNT(*)::int FROM "DeviceCommand" c WHERE c."deviceId" = d.id AND c.status='PENDING') AS "pendingCommands"
       FROM "IotDevice" d WHERE ${where.join(' AND ')}
       ORDER BY d."updatedAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ devices: rows.rows, total: count.rows[0].total })
  } catch (e: any) {
    console.error('[devices GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { name, serialNumber, deviceType, protocol, location, groupId, meterNumber, tariffKesPerKwh, firmwareId, metadata } = body || {}
    if (!name || !name.trim()) return NextResponse.json({ error: 'name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const ingestToken = require('crypto').randomBytes(24).toString('hex')
    const r = await pool.query(
      `INSERT INTO "IotDevice"
       (id,"organizationId","groupId",name,"serialNumber","deviceType",protocol,location,status,"ingestToken",
        "meterNumber","tariffKesPerKwh","firmwareId",metadata,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE',$9,$10,$11,$12,$13::jsonb,$14,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, groupId || null, name.trim(), serialNumber || null,
       deviceType || 'METER', protocol || 'HTTP', location || null,
       ingestToken, meterNumber || null, tariffKesPerKwh ?? null, firmwareId || null,
       JSON.stringify(metadata || {}), s.userId])
    return NextResponse.json({ device: r.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[devices POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}