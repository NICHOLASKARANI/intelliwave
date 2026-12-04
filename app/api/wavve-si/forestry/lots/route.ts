export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status')
  const where = ['l."organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`l.status=$${params.length}`) }
  const rows = await pool.query(
    `SELECT l.*, f.name AS "standName" FROM "TimberLot" l LEFT JOIN "ForestStand" f ON f.id=l."standId"
     WHERE ${where.join(' AND ')} ORDER BY l."createdAt" DESC LIMIT 300`, params)
  return NextResponse.json({ lots: rows.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { standId, permitId, species, volumeM3, gradeQuality, priceKesPerM3, storageLocation, notes } = b || {}
    if (!standId || !volumeM3) return NextResponse.json({ error: 'standId and volumeM3 required' }, { status: 400 })
    const seq = String(Date.now()).slice(-6)
    const lotNo = `LOT-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "TimberLot" (id,"organizationId","standId","permitId","lotNo",species,"volumeM3","gradeQuality","priceKesPerM3","harvestDate",status,"storageLocation",notes,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW(),'AVAILABLE',$10,$11,$12,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, standId, permitId || null, lotNo, species || null, Number(volumeM3), gradeQuality || 'A', priceKesPerM3 ?? null, storageLocation || null, notes || null, s.userId])
    return NextResponse.json({ lot: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}