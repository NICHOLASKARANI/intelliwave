export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(`SELECT * FROM "BillingCoupon" WHERE "organizationId"=$1 ORDER BY "createdAt" DESC LIMIT 200`, [s.organizationId])
  return NextResponse.json({ coupons: r.rows })
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { code, description, planId, discountType, discountValue, maxRedemptions, validTo } = b || {}
    if (!code || discountValue == null) return NextResponse.json({ error: 'code and discountValue required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "BillingCoupon" (id,"organizationId","planId",code,description,"discountType","discountValue","currencyCode","maxRedemptions","validTo",status,"createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,'KES',$8,$9,'ACTIVE',NOW()) RETURNING *`,
      [id, s.organizationId, planId || null, code.trim().toUpperCase(), description || null,
       discountType || 'PERCENT', Number(discountValue), maxRedemptions ?? null, validTo || null])
    return NextResponse.json({ coupon: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}