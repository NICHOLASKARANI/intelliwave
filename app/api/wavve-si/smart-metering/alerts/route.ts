export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const ack = req.nextUrl.searchParams.get('acknowledged')
    const deviceId = req.nextUrl.searchParams.get('deviceId')
    const where = ['a."organizationId"=$1']; const params: any[] = [s.organizationId]
    if (ack === 'true' || ack === 'false') { params.push(ack === 'true'); where.push(`a.acknowledged=$${params.length}`) }
    if (deviceId) { params.push(deviceId); where.push(`a."deviceId"=$${params.length}`) }
    const r = await pool.query(
      `SELECT a.*, d.name AS "deviceName" FROM "DeviceAlert" a
       LEFT JOIN "IotDevice" d ON d.id = a."deviceId"
       WHERE ${where.join(' AND ')} ORDER BY a."createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ alerts: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id } = b || {}
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    const r = await pool.query(
      `UPDATE "DeviceAlert" SET acknowledged=true, "acknowledgedBy"=$3, "acknowledgedAt"=NOW()
       WHERE id=$1 AND "organizationId"=$2 RETURNING *`, [id, s.organizationId, s.userId])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ alert: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}