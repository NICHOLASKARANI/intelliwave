export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`status=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "MunicipalWaiver" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 200`, params)
  return NextResponse.json({ waivers: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { assessmentId, reason, amountKes } = b || {}
    if (!assessmentId || !reason || amountKes == null) return NextResponse.json({ error: 'assessmentId, reason, amountKes required' }, { status: 400 })
    const a = await pool.query(`SELECT id FROM "MunicipalAssessment" WHERE id=$1 AND "organizationId"=$2`, [assessmentId, s.organizationId])
    if (a.rows.length === 0) return NextResponse.json({ error: 'Assessment not found' }, { status: 404 })
    const seq = String(Date.now()).slice(-6)
    const waiverNo = `WVR-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "MunicipalWaiver" (id,"organizationId","assessmentId","waiverNo",reason,"amountKes",status,"createdBy","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,'PENDING',$7,NOW()) RETURNING *`,
      [id, s.organizationId, assessmentId, waiverNo, reason, Number(amountKes), s.userId])
    return NextResponse.json({ waiver: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}
export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id, status, rejectionReason } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = [`status = $3`]; const vals: any[] = [id, s.organizationId, status]
    if (status === 'APPROVED') { sets.push(`"approvedAt" = NOW()`); sets.push(`"approvedBy" = $${vals.push(s.userId)}`) }
    if (rejectionReason) { vals.push(rejectionReason); sets.push(`"rejectionReason" = $${vals.length}`) }
    const r = await pool.query(`UPDATE "MunicipalWaiver" SET ${sets.join(', ')} WHERE id=$1 AND "organizationId"=$2 RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (status === 'APPROVED') {
      await pool.query(`UPDATE "MunicipalAssessment" SET status='WAIVED', "updatedAt"=NOW() WHERE id=(SELECT "assessmentId" FROM "MunicipalWaiver" WHERE id=$1) AND "organizationId"=$2`, [id, s.organizationId])
    }
    return NextResponse.json({ waiver: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}