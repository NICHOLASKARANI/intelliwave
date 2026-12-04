export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`status=$${params.length}`) }
  const r = await pool.query(
    `SELECT p.*,
      (SELECT COUNT(*)::int FROM "WelfareApplication" a WHERE a."programId"=p.id) AS "applicationCount",
      (SELECT COUNT(*)::int FROM "WelfareDisbursement" d WHERE d."programId"=p.id AND d.status='PAID') AS "paidCount"
     FROM "WelfareProgram" p WHERE ${where.join(' AND ')} ORDER BY p."createdAt" DESC LIMIT 200`, params)
  return NextResponse.json({ programs: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { code, name, description, programType, benefitKes, frequency, maxBeneficiaries, eligibilityRules } = b || {}
    if (!code || !name) return NextResponse.json({ error: 'code and name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "WelfareProgram" (id,"organizationId",code,name,description,"programType","benefitKes",frequency,"maxBeneficiaries","eligibilityRules",status,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,'ACTIVE',$11,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, code, name, description || null, programType || 'CASH', benefitKes ?? 0, frequency || 'MONTHLY', maxBeneficiaries ?? null, JSON.stringify(eligibilityRules || {}), s.userId])
    return NextResponse.json({ program: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}