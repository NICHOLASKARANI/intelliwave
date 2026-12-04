export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const sp = req.nextUrl.searchParams
  const status = sp.get('status'); const bloodType = sp.get('bloodType'); const q = sp.get('q')
  const where = ['"organizationId" = $1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`status = $${params.length}`) }
  if (bloodType) { params.push(bloodType); where.push(`"bloodType" = $${params.length}`) }
  if (q) { params.push(`%${q}%`); where.push(`("fullName" ILIKE $${params.length} OR code ILIKE $${params.length} OR phone ILIKE $${params.length})`) }
  const rows = await pool.query(
    `SELECT d.*, (SELECT COUNT(*)::int FROM "BloodDonation" b WHERE b."donorId"=d.id) AS "donationCount"
     FROM "BloodDonor" d WHERE ${where.join(' AND ')} ORDER BY d."updatedAt" DESC LIMIT 200`, params)
  return NextResponse.json({ donors: rows.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { fullName, phone, email, gender, bloodType, weightKg, county, notes } = b || {}
    if (!fullName || !bloodType) return NextResponse.json({ error: 'fullName and bloodType required' }, { status: 400 })
    const seq = String(Date.now()).slice(-6)
    const code = `DON-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "BloodDonor" (id,"organizationId",code,"fullName",phone,email,gender,"bloodType","weightKg",county,status,notes,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'ACTIVE',$11,$12,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, code, fullName, phone || null, email || null, gender || null, bloodType, weightKg ?? null, county || null, notes || null, s.userId])
    return NextResponse.json({ donor: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}