export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const sp = req.nextUrl.searchParams
  const status = sp.get('status'); const assetId = sp.get('assetId')
  const where = ['l."organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`l.status=$${params.length}`) }
  if (assetId) { params.push(assetId); where.push(`l."assetId"=$${params.length}`) }
  const r = await pool.query(
    `SELECT l.*, a.title AS "assetTitle" FROM "MediaLicense" l
     LEFT JOIN "MediaAsset" a ON a.id = l."assetId"
     WHERE ${where.join(' AND ')} ORDER BY l."createdAt" DESC LIMIT 200`, params)
  return NextResponse.json({ licenses: r.rows })
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { assetId, licenseeName, licenseeEmail, licenseType, feeKes, paymentRef, validTo, notes } = b || {}
    if (!assetId || !licenseeName) return NextResponse.json({ error: 'assetId and licenseeName required' }, { status: 400 })
    const asset = await pool.query(`SELECT id FROM "MediaAsset" WHERE id=$1 AND "organizationId"=$2`, [assetId, s.organizationId])
    if (asset.rows.length === 0) return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "MediaLicense"
       (id,"organizationId","assetId","licenseeName","licenseeEmail","licenseType","feeKes","paymentRef",status,"validTo",notes,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE',$9,$10,$11,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, assetId, licenseeName, licenseeEmail || null,
       licenseType || 'STANDARD', feeKes ?? null, paymentRef || null, validTo || null, notes || null, s.userId])
    return NextResponse.json({ license: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id, status } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    if (!['ACTIVE','EXPIRED','REVOKED'].includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    const r = await pool.query(
      `UPDATE "MediaLicense" SET status=$3, "updatedAt"=NOW() WHERE id=$1 AND "organizationId"=$2 RETURNING *`,
      [id, s.organizationId, status])
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ license: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}