export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const q = req.nextUrl.searchParams.get('q') || ''
    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR "assetTag" ILIKE $${params.length} OR hostname ILIKE $${params.length})`) }
    const res = await pool.query(
      `SELECT a.*, (
        SELECT COUNT(*)::int FROM "itsm_incident" i WHERE i."assetId" = a.id AND i.status NOT IN ('CLOSED','RESOLVED')
      ) AS "openIncidents", (
        SELECT COUNT(*)::int FROM "itsm_asset_vulnerability" av WHERE av."assetId" = a.id AND av.status = 'AFFECTED'
      ) AS "openVulns"
       FROM "itsm_asset" a WHERE ${where.join(' AND ')} ORDER BY a."assetTag" LIMIT 500`, params)
    return NextResponse.json({ assets: res.rows, total: res.rows.length })
  } catch (e: any) {
    console.error('[itsm assets GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { assetTag, name, assetType, manufacturer, model, serialNumber, ipAddress, hostname, location, owner, environment, criticality, notes } = b || {}
    if (!assetTag || !name) return NextResponse.json({ error: 'assetTag and name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "itsm_asset"
       (id, "organizationId", "assetTag", name, "assetType", manufacturer, model, "serialNumber",
        "ipAddress", hostname, location, owner, environment, criticality, status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'ACTIVE',$15,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, assetTag, name, assetType || 'SERVER',
       manufacturer || null, model || null, serialNumber || null,
       ipAddress || null, hostname || null, location || null, owner || null,
       environment || 'PRODUCTION', criticality || 'MEDIUM', notes || null])
    return NextResponse.json({ asset: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[itsm assets POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}