export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const method = req.nextUrl.searchParams.get('method')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (method) { params.push(method); where.push(`method=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "MunicipalCollection" WHERE ${where.join(' AND ')} ORDER BY "receivedAt" DESC LIMIT 300`, params)
  return NextResponse.json({ collections: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { payerName, payerPhone, amountKes, method, paymentRef, county, ward, assessmentId, permitId, marketFeeId, notes } = b || {}
    if (amountKes == null) return NextResponse.json({ error: 'amountKes required' }, { status: 400 })
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const id = require('crypto').randomUUID()
      await client.query(
        `INSERT INTO "MunicipalCollection"
         (id,"organizationId","payerName","payerPhone","amountKes",method,"paymentRef",county,ward,status,"assessmentId","permitId","marketFeeId",notes,"receivedBy","receivedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'CONFIRMED',$10,$11,$12,$13,$14,NOW())`,
        [id, s.organizationId, payerName || null, payerPhone || null, Number(amountKes), method || 'MPESA', paymentRef || null, county || null, ward || null, assessmentId || null, permitId || null, marketFeeId || null, notes || null, s.userId])
      if (assessmentId) {
        await client.query(`UPDATE "MunicipalAssessment" SET "paidKes" = COALESCE("paidKes",0) + $1, status = CASE WHEN ("paidKes" + $1) >= "computedKes" THEN 'PAID' ELSE 'PARTIAL' END, "updatedAt" = NOW() WHERE id=$2 AND "organizationId"=$3`, [Number(amountKes), assessmentId, s.organizationId])
      }
      if (permitId) {
        await client.query(`UPDATE "MunicipalPermit" SET "paidKes" = COALESCE("paidKes",0) + $1, status = CASE WHEN ("paidKes" + $1) >= "feeKes" THEN 'ACTIVE' ELSE status END, "updatedAt" = NOW() WHERE id=$2 AND "organizationId"=$3`, [Number(amountKes), permitId, s.organizationId])
      }
      if (marketFeeId) {
        await client.query(`UPDATE "MarketFee" SET "paidKes" = COALESCE("paidKes",0) + $1, status = CASE WHEN ("paidKes" + $1) >= "amountKes" THEN 'PAID' ELSE status END WHERE id=$2 AND "organizationId"=$3`, [Number(amountKes), marketFeeId, s.organizationId])
      }
      await client.query('COMMIT')
      return NextResponse.json({ id }, { status: 201 })
    } catch (err) { await client.query('ROLLBACK'); throw err } finally { client.release() }
  } catch (e: any) { console.error('[col POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}