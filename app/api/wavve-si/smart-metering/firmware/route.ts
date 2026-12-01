export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(`SELECT * FROM "DeviceFirmware" WHERE "organizationId"=$1 ORDER BY "createdAt" DESC LIMIT 200`, [s.organizationId])
  return NextResponse.json({ firmwares: r.rows })
}

export async function POST(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const b = await req.json(); const { version, deviceType, notes, checksum } = b || {}
  if (!version || !deviceType) return NextResponse.json({ error: 'version and deviceType required' }, { status: 400 })
  const id = require('crypto').randomUUID()
  const r = await pool.query(
    `INSERT INTO "DeviceFirmware" (id,"organizationId",version,"deviceType",notes,checksum,"isActive","createdAt")
     VALUES ($1,$2,$3,$4,$5,$6,true,NOW()) RETURNING *`,
    [id, s.organizationId, version, deviceType, notes || null, checksum || null])
  return NextResponse.json({ firmware: r.rows[0] }, { status: 201 })
}