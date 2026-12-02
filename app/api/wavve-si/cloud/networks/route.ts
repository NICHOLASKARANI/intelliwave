export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(`SELECT * FROM "NetworkSegment" WHERE "organizationId"=$1 ORDER BY "createdAt" DESC LIMIT 200`, [s.organizationId])
  return NextResponse.json({ networks: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { nodeId, name, cidr, vlan, gateway, region } = b || {}
    if (!name || !cidr) return NextResponse.json({ error: 'name and cidr required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "NetworkSegment" (id,"organizationId","nodeId",name,cidr,vlan,gateway,region,status,metadata,"createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE','{}'::jsonb,NOW()) RETURNING *`,
      [id, s.organizationId, nodeId || null, name, cidr, vlan ?? null, gateway || null, region || null])
    return NextResponse.json({ network: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}