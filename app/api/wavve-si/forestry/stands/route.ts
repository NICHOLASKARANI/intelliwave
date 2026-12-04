export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const sp = req.nextUrl.searchParams; const status = sp.get('status'); const standType = sp.get('standType'); const q = sp.get('q')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`status=$${params.length}`) }
  if (standType) { params.push(standType); where.push(`"standType"=$${params.length}`) }
  if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR code ILIKE $${params.length})`) }
  const rows = await pool.query(
    `SELECT f.*,
      (SELECT COUNT(*)::int FROM "TreeInventory" t WHERE t."standId"=f.id) AS "treeCount",
      (SELECT COUNT(*)::int FROM "HarvestPermit" p WHERE p."standId"=f.id AND p.status='ACTIVE') AS "activePermits"
     FROM "ForestStand" f WHERE ${where.join(' AND ')} ORDER BY f."updatedAt" DESC LIMIT 200`, params)
  return NextResponse.json({ stands: rows.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { code, name, description, standType, species, county, forestStation, areaHa, gpsLat, gpsLng, plantedYear } = b || {}
    if (!code || !name) return NextResponse.json({ error: 'code and name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "ForestStand" (id,"organizationId",code,name,description,"standType",species,county,"forestStation","areaHa","gpsLat","gpsLng","plantedYear",status,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'ACTIVE',$14,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, code, name, description || null, standType || 'PLANTATION', species || null, county || null, forestStation || null, areaHa ?? null, gpsLat ?? null, gpsLng ?? null, plantedYear ?? null, s.userId])
    return NextResponse.json({ stand: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}