export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(
    `SELECT c.*, (SELECT COUNT(*)::int FROM "MediaAsset" a WHERE a."collectionId"=c.id) AS "assetCount"
     FROM "MediaCollection" c WHERE c."organizationId"=$1 ORDER BY c."createdAt" DESC LIMIT 200`, [s.organizationId])
  return NextResponse.json({ collections: r.rows })
}

export async function POST(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const b = await req.json(); const { name, description, kind } = b || {}
  if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 })
  const id = require('crypto').randomUUID()
  const r = await pool.query(
    `INSERT INTO "MediaCollection" (id,"organizationId",name,description,kind,"createdAt","updatedAt")
     VALUES ($1,$2,$3,$4,$5,NOW(),NOW()) RETURNING *`,
    [id, s.organizationId, name, description || null, kind || 'GALLERY'])
  return NextResponse.json({ collection: r.rows[0] }, { status: 201 })
}