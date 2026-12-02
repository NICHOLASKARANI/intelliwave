export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const nodeId = req.nextUrl.searchParams.get('nodeId')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (nodeId) { params.push(nodeId); where.push(`"nodeId"=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "CapacityMetric" WHERE ${where.join(' AND ')} ORDER BY "recordedAt" DESC LIMIT 500`, params)
  return NextResponse.json({ metrics: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { nodeId, metricKey, value, unit } = b || {}
    if (!nodeId || !metricKey || value == null) return NextResponse.json({ error: 'nodeId, metricKey, value required' }, { status: 400 })
    const n = await pool.query(`SELECT id FROM "ComputeNode" WHERE id=$1 AND "organizationId"=$2`, [nodeId, s.organizationId])
    if (n.rows.length === 0) return NextResponse.json({ error: 'Node not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "CapacityMetric" (id,"organizationId","nodeId","metricKey",value,unit,"recordedAt")
       VALUES ($1,$2,$3,$4,$5,$6,NOW()) RETURNING *`,
      [id, s.organizationId, nodeId, metricKey, Number(value), unit || '%'])
    return NextResponse.json({ metric: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}