export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const assetId = req.nextUrl.searchParams.get('assetId')
  const where = ['r."organizationId"=$1']; const params: any[] = [s.organizationId]
  if (assetId) { params.push(assetId); where.push(`r."assetId"=$${params.length}`) }
  const r = await pool.query(
    `SELECT r.*, a.title AS "assetTitle" FROM "MediaRight" r
     LEFT JOIN "MediaAsset" a ON a.id = r."assetId"
     WHERE ${where.join(' AND ')} ORDER BY r."expiresAt" ASC NULLS LAST LIMIT 200`, params)
  return NextResponse.json({ rights: r.rows })
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { assetId, rightType, holder, territory, startsAt, expiresAt, documentUrl, notes } = b || {}
    if (!assetId || !rightType || !holder) return NextResponse.json({ error: 'assetId, rightType, holder required' }, { status: 400 })
    const asset = await pool.query(`SELECT id FROM "MediaAsset" WHERE id=$1 AND "organizationId"=$2`, [assetId, s.organizationId])
    if (asset.rows.length === 0) return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "MediaRight"
       (id,"organizationId","assetId","rightType",holder,territory,"startsAt","expiresAt",status,"documentUrl",notes,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE',$9,$10,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, assetId, rightType, holder, territory || null,
       startsAt || new Date(), expiresAt || null, documentUrl || null, notes || null])
    return NextResponse.json({ right: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}