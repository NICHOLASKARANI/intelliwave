export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status'); const rateType = sp.get('rateType'); const q = sp.get('q')
    const where = ['"organizationId" = $1']; const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (rateType) { params.push(rateType); where.push(`"rateType" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR code ILIKE $${params.length})`) }
    const rows = await pool.query(
      `SELECT r.*,
        (SELECT COUNT(*)::int FROM "MunicipalAssessment" a WHERE a."rateId"=r.id) AS "assessmentCount",
        (SELECT COUNT(*)::int FROM "MunicipalPermit" p WHERE p."rateId"=r.id) AS "permitCount",
        (SELECT COUNT(*)::int FROM "MarketFee" f WHERE f."rateId"=r.id) AS "marketFeeCount"
       FROM "MunicipalRate" r WHERE ${where.join(' AND ')} ORDER BY r."updatedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ rates: rows.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { code, name, description, rateType, basis, amountKes, percentageBps, county, fiscalYear, metadata } = b || {}
    if (!code || !name) return NextResponse.json({ error: 'code and name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "MunicipalRate" (id,"organizationId",code,name,description,"rateType",basis,"amountKes","percentageBps",county,"fiscalYear",status,metadata,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'ACTIVE',$12::jsonb,$13,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, code.trim(), name.trim(), description || null, rateType || 'PROPERTY', basis || 'FIXED', amountKes ?? 0, percentageBps ?? null, county || null, fiscalYear || null, JSON.stringify(metadata || {}), s.userId])
    return NextResponse.json({ rate: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}