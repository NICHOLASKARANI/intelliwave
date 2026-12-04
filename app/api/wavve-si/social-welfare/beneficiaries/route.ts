export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status'); const county = sp.get('county'); const q = sp.get('q')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))
    const where = ['"organizationId" = $1']; const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (county) { params.push(county); where.push(`county = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`("fullName" ILIKE $${params.length} OR code ILIKE $${params.length} OR "nationalId" ILIKE $${params.length})`) }
    const count = await pool.query(`SELECT COUNT(*)::int AS total FROM "Beneficiary" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rows = await pool.query(
      `SELECT b.*,
        (SELECT COUNT(*)::int FROM "WelfareApplication" a WHERE a."beneficiaryId"=b.id) AS "applicationCount",
        (SELECT COALESCE(SUM("amountKes"),0) FROM "WelfareDisbursement" d WHERE d."beneficiaryId"=b.id AND d.status='PAID') AS "totalPaidKes"
       FROM "Beneficiary" b WHERE ${where.join(' AND ')} ORDER BY b."updatedAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ beneficiaries: rows.rows, total: count.rows[0].total })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { fullName, nationalId, phone, email, gender, county, ward, village, householdSize, monthlyIncomeKes, shaNumber, vulnerableGroup, metadata } = b || {}
    if (!fullName) return NextResponse.json({ error: 'fullName required' }, { status: 400 })
    const seq = String(Date.now()).slice(-6)
    const code = `BEN-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "Beneficiary"
       (id,"organizationId",code,"fullName","nationalId",phone,email,gender,county,ward,village,"householdSize","monthlyIncomeKes","shaNumber","vulnerableGroup",status,metadata,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'ACTIVE',$16::jsonb,$17,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, code, fullName, nationalId || null, phone || null, email || null, gender || null, county || null, ward || null, village || null, householdSize ?? null, monthlyIncomeKes ?? null, shaNumber || null, vulnerableGroup || null, JSON.stringify(metadata || {}), s.userId])
    return NextResponse.json({ beneficiary: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}