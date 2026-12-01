export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(`SELECT * FROM "MediaVersion" WHERE "assetId"=$1 AND "organizationId"=$2 ORDER BY "createdAt" DESC`, [params.id, s.organizationId])
  return NextResponse.json({ versions: r.rows })
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { versionLabel, externalUrl, sizeBytes, notes } = b || {}
    if (!versionLabel || !externalUrl) return NextResponse.json({ error: 'versionLabel and externalUrl required' }, { status: 400 })
    const asset = await pool.query(`SELECT id FROM "MediaAsset" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (asset.rows.length === 0) return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "MediaVersion" (id,"organizationId","assetId","versionLabel","externalUrl","sizeBytes",notes,"createdBy","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW()) RETURNING *`,
      [id, s.organizationId, params.id, versionLabel, externalUrl, sizeBytes ?? null, notes || null, s.userId])
    return NextResponse.json({ version: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}