export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`status=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "MunicipalPermit" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 300`, params)
  return NextResponse.json({ permits: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { rateId, permitType, holderName, holderPhone, holderEmail, businessName, location, county, ward, validFrom, validTo, feeKes, notes } = b || {}
    if (!holderName || !validFrom || !validTo || feeKes == null) return NextResponse.json({ error: 'holderName, validFrom, validTo, feeKes required' }, { status: 400 })
    const seq = String(Date.now()).slice(-6)
    const permitNo = `PMT-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "MunicipalPermit"
       (id,"organizationId","rateId","permitNo","permitType","holderName","holderPhone","holderEmail","businessName",location,county,ward,"validFrom","validTo","feeKes","paidKes",status,notes,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,0,'PENDING',$16,$17,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, rateId || null, permitNo, permitType || 'BUSINESS', holderName, holderPhone || null, holderEmail || null, businessName || null, location || null, county || null, ward || null, validFrom, validTo, Number(feeKes), notes || null, s.userId])
    return NextResponse.json({ permit: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}