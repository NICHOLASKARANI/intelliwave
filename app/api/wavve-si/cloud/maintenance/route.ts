export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(
    `SELECT m.*, n.name AS "nodeName" FROM "MaintenanceWindow" m LEFT JOIN "ComputeNode" n ON n.id = m."nodeId"
     WHERE m."organizationId"=$1 ORDER BY m."scheduledStart" ASC LIMIT 200`, [s.organizationId])
  return NextResponse.json({ windows: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { nodeId, title, description, windowType, scheduledStart, scheduledEnd } = b || {}
    if (!title || !scheduledStart || !scheduledEnd) return NextResponse.json({ error: 'title, scheduledStart, scheduledEnd required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "MaintenanceWindow" (id,"organizationId","nodeId",title,description,"windowType",status,"scheduledStart","scheduledEnd","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,'SCHEDULED',$7,$8,NOW()) RETURNING *`,
      [id, s.organizationId, nodeId || null, title, description || null, windowType || 'PATCH', scheduledStart, scheduledEnd])
    return NextResponse.json({ window: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}