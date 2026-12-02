export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(`SELECT * FROM "StorageVolume" WHERE "organizationId"=$1 ORDER BY "createdAt" DESC LIMIT 300`, [s.organizationId])
  return NextResponse.json({ volumes: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { nodeId, name, volumeType, sizeGb, mountPoint, costKesMonth } = b || {}
    if (!name || sizeGb == null) return NextResponse.json({ error: 'name and sizeGb required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "StorageVolume" (id,"organizationId","nodeId",name,"volumeType","sizeGb","usedGb","mountPoint",status,"costKesMonth","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,0,$7,'ACTIVE',$8,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, nodeId || null, name, volumeType || 'SSD', Number(sizeGb), mountPoint || null, costKesMonth ?? null])
    return NextResponse.json({ volume: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}