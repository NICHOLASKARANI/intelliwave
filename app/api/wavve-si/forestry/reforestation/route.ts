export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const activityType = req.nextUrl.searchParams.get('activityType')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (activityType) { params.push(activityType); where.push(`"activityType"=$${params.length}`) }
  const rows = await pool.query(`SELECT * FROM "Reforestation" WHERE ${where.join(' AND ')} ORDER BY "performedAt" DESC LIMIT 300`, params)
  return NextResponse.json({ reforestations: rows.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { standId, activityType, species, treesPlanted, areaHa, county, performedBy, survivalRatePct, costKes, notes } = b || {}
    const seq = String(Date.now()).slice(-6)
    const activityNo = `REF-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "Reforestation" (id,"organizationId","standId","activityNo","activityType",species,"treesPlanted","areaHa",county,"performedAt","performedBy","survivalRatePct","costKes",notes,"createdBy","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW(),$10,$11,$12,$13,$14,NOW()) RETURNING *`,
      [id, s.organizationId, standId || null, activityNo, activityType || 'PLANTING', species || null, treesPlanted ?? 0, areaHa ?? null, county || null, performedBy || null, survivalRatePct ?? null, costKes ?? null, notes || null, s.userId])
    return NextResponse.json({ reforestation: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}