export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const lotId = req.nextUrl.searchParams.get('lotId')
  const where = ['c."organizationId"=$1']; const params: any[] = [s.organizationId]
  if (lotId) { params.push(lotId); where.push(`c."lotId"=$${params.length}`) }
  const rows = await pool.query(
    `SELECT c.*, l."lotNo" FROM "ChainOfCustody" c LEFT JOIN "TimberLot" l ON l.id=c."lotId"
     WHERE ${where.join(' AND ')} ORDER BY c."transferAt" DESC LIMIT 300`, params)
  return NextResponse.json({ custody: rows.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { lotId, custodianName, custodianType, location, volumeM3, documentRef, notes } = b || {}
    if (!lotId || !custodianName) return NextResponse.json({ error: 'lotId and custodianName required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "ChainOfCustody" (id,"organizationId","lotId","custodianName","custodianType",location,"transferAt","volumeM3","documentRef",notes,"createdBy","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,NOW(),$7,$8,$9,$10,NOW()) RETURNING *`,
      [id, s.organizationId, lotId, custodianName, custodianType || 'SAWMILL', location || null, volumeM3 ?? null, documentRef || null, notes || null, s.userId])
    return NextResponse.json({ custody: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}