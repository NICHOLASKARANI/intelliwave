export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status')
  const where = ['a."organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`a.status=$${params.length}`) }
  const r = await pool.query(
    `SELECT a.*, p.name AS "programName", b."fullName" AS "beneficiaryName" FROM "WelfareApplication" a
     LEFT JOIN "WelfareProgram" p ON p.id=a."programId"
     LEFT JOIN "Beneficiary" b ON b.id=a."beneficiaryId"
     WHERE ${where.join(' AND ')} ORDER BY a."createdAt" DESC LIMIT 300`, params)
  return NextResponse.json({ applications: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { programId, beneficiaryId, eligibilityScore, notes } = b || {}
    if (!programId || !beneficiaryId) return NextResponse.json({ error: 'programId and beneficiaryId required' }, { status: 400 })
    const seq = String(Date.now()).slice(-6)
    const applicationNo = `APP-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "WelfareApplication" (id,"organizationId","programId","beneficiaryId","applicationNo",status,"eligibilityScore",notes,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,'PENDING',$6,$7,$8,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, programId, beneficiaryId, applicationNo, eligibilityScore ?? null, notes || null, s.userId])
    return NextResponse.json({ application: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}
export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id, status, rejectionReason } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = [`status = $3`]; const vals: any[] = [id, s.organizationId, status]
    if (rejectionReason) { vals.push(rejectionReason); sets.push(`"rejectionReason" = $${vals.length}`) }
    if (status === 'APPROVED' || status === 'REJECTED') { sets.push(`"reviewedAt" = NOW()`); sets.push(`"reviewedBy" = $${vals.push(s.userId)}`) }
    const r = await pool.query(`UPDATE "WelfareApplication" SET ${sets.join(', ')}, "updatedAt"=NOW() WHERE id=$1 AND "organizationId"=$2 RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ application: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}