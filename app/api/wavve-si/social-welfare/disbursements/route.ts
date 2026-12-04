export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status'); const method = req.nextUrl.searchParams.get('method')
  const where = ['d."organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`d.status=$${params.length}`) }
  if (method) { params.push(method); where.push(`d.method=$${params.length}`) }
  const r = await pool.query(
    `SELECT d.*, p.name AS "programName", b."fullName" AS "beneficiaryName" FROM "WelfareDisbursement" d
     LEFT JOIN "WelfareProgram" p ON p.id=d."programId"
     LEFT JOIN "Beneficiary" b ON b.id=d."beneficiaryId"
     WHERE ${where.join(' AND ')} ORDER BY d."createdAt" DESC LIMIT 300`, params)
  return NextResponse.json({ disbursements: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { programId, applicationId, beneficiaryId, amountKes, method, notes } = b || {}
    if (!programId || !beneficiaryId || amountKes == null) return NextResponse.json({ error: 'programId, beneficiaryId, amountKes required' }, { status: 400 })
    const seq = String(Date.now()).slice(-6)
    const disbursementNo = `DSB-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "WelfareDisbursement" (id,"organizationId","programId","applicationId","beneficiaryId","disbursementNo","amountKes",method,status,notes,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'PENDING',$9,$10,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, programId, applicationId || null, beneficiaryId, disbursementNo, Number(amountKes), method || 'MPESA', notes || null, s.userId])
    return NextResponse.json({ disbursement: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}
export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id, status, paymentRef, failureReason } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = [`status = $3`]; const vals: any[] = [id, s.organizationId, status]
    if (paymentRef) { vals.push(paymentRef); sets.push(`"paymentRef" = $${vals.length}`) }
    if (failureReason) { vals.push(failureReason); sets.push(`"failureReason" = $${vals.length}`) }
    if (status === 'PAID') { sets.push(`"paidAt" = NOW()`); sets.push(`"approvedBy" = $${vals.push(s.userId)}`) }
    const r = await pool.query(`UPDATE "WelfareDisbursement" SET ${sets.join(', ')}, "updatedAt"=NOW() WHERE id=$1 AND "organizationId"=$2 RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ disbursement: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}