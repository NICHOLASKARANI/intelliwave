export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const standId = req.nextUrl.searchParams.get('standId')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (standId) { params.push(standId); where.push(`"standId"=$${params.length}`) }
  const rows = await pool.query(`SELECT * FROM "TreeInventory" WHERE ${where.join(' AND ')} ORDER BY "inventoryDate" DESC LIMIT 300`, params)
  return NextResponse.json({ trees: rows.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { standId, species, dbhCm, heightM, volumeM3, treeCount, gpsLat, gpsLng, healthStatus, notes } = b || {}
    if (!standId || !species) return NextResponse.json({ error: 'standId and species required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "TreeInventory" (id,"organizationId","standId",species,"dbhCm","heightM","volumeM3","treeCount","gpsLat","gpsLng","healthStatus",notes,"inventoryDate","createdBy","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW(),$13,NOW()) RETURNING *`,
      [id, s.organizationId, standId, species, dbhCm ?? null, heightM ?? null, volumeM3 ?? null, treeCount ?? 1, gpsLat ?? null, gpsLng ?? null, healthStatus || 'HEALTHY', notes || null, s.userId])
    return NextResponse.json({ tree: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}