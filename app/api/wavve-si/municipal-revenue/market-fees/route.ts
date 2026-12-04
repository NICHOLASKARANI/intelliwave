export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`status=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "MarketFee" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 300`, params)
  return NextResponse.json({ fees: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { rateId, marketName, stallNumber, vendorName, vendorPhone, county, ward, amountKes, notes } = b || {}
    if (!vendorName || amountKes == null) return NextResponse.json({ error: 'vendorName and amountKes required' }, { status: 400 })
    const seq = String(Date.now()).slice(-6)
    const feeNumber = `MKF-${new Date().getFullYear()}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "MarketFee" (id,"organizationId","rateId","feeNumber","marketName","stallNumber","vendorName","vendorPhone",county,ward,"feeDate","amountKes","paidKes",status,notes,"createdBy","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW(),$11,0,'OPEN',$12,$13,NOW()) RETURNING *`,
      [id, s.organizationId, rateId || null, feeNumber, marketName || null, stallNumber || null, vendorName, vendorPhone || null, county || null, ward || null, Number(amountKes), notes || null, s.userId])
    return NextResponse.json({ fee: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}