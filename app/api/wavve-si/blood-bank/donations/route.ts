export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status')
  const where = ['d."organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`d.status=$${params.length}`) }
  const rows = await pool.query(
    `SELECT d.*, dn."fullName" AS "donorName" FROM "BloodDonation" d
     LEFT JOIN "BloodDonor" dn ON dn.id=d."donorId"
     WHERE ${where.join(' AND ')} ORDER BY d."collectedAt" DESC LIMIT 300`, params)
  return NextResponse.json({ donations: rows.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { donorId, bloodType, volumeMl, donationType, hemoglobinGdl, donorPaidKes, donorPaymentRef, notes } = b || {}
    if (!donorId || !bloodType) return NextResponse.json({ error: 'donorId and bloodType required' }, { status: 400 })
    const seq = String(Date.now()).slice(-6)
    const donationNo = `DNT-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "BloodDonation" (id,"organizationId","donorId","donationNo","bloodType","volumeMl","donationType","hemoglobinGdl",status,"donorPaidKes","donorPaymentRef",notes,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'COLLECTED',$9,$10,$11,$12,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, donorId, donationNo, bloodType, volumeMl ?? 450, donationType || 'VOLUNTARY', hemoglobinGdl ?? null, donorPaidKes ?? null, donorPaymentRef || null, notes || null, s.userId])
    await pool.query(`UPDATE "BloodDonor" SET "totalDonations"="totalDonations"+1, "lastDonatedAt"=NOW(), "updatedAt"=NOW() WHERE id=$1`, [donorId])
    return NextResponse.json({ donation: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}