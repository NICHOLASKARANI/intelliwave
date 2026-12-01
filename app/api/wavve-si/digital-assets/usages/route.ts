export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(
    `SELECT u.*, a.title AS "assetTitle", l."licenseeName" FROM "MediaUsage" u
     LEFT JOIN "MediaAsset" a ON a.id = u."assetId"
     LEFT JOIN "MediaLicense" l ON l.id = u."licenseId"
     WHERE u."organizationId"=$1 ORDER BY u."occurredAt" DESC LIMIT 200`, [s.organizationId])
  return NextResponse.json({ usages: r.rows })
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { licenseId, assetId, channel, location, notes } = b || {}
    if (!licenseId || !assetId) return NextResponse.json({ error: 'licenseId and assetId required' }, { status: 400 })
    const l = await pool.query(`SELECT id FROM "MediaLicense" WHERE id=$1 AND "organizationId"=$2`, [licenseId, s.organizationId])
    if (l.rows.length === 0) return NextResponse.json({ error: 'License not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "MediaUsage" (id,"organizationId","licenseId","assetId",channel,location,notes,"occurredAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,NOW()) RETURNING *`,
      [id, s.organizationId, licenseId, assetId, channel || 'WEB', location || null, notes || null])
    return NextResponse.json({ usage: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}