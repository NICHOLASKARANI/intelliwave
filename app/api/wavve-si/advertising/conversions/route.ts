export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const campaignId = req.nextUrl.searchParams.get('campaignId')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (campaignId) { params.push(campaignId); where.push(`"campaignId"=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "AdConversion" WHERE ${where.join(' AND ')} ORDER BY "attributedAt" DESC LIMIT 500`, params)
  return NextResponse.json({ conversions: r.rows })
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { campaignId, conversionType, valueKes, paymentRef, leadId, customerId, metadata } = b || {}
    if (!campaignId) return NextResponse.json({ error: 'campaignId required' }, { status: 400 })
    const camp = await pool.query(`SELECT id FROM "AdCampaign" WHERE id=$1 AND "organizationId"=$2`, [campaignId, s.organizationId])
    if (camp.rows.length === 0) return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AdConversion" (id,"organizationId","campaignId","conversionType","valueKes","paymentRef","leadId","customerId","attributedAt",metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW(),$9::jsonb) RETURNING *`,
      [id, s.organizationId, campaignId, conversionType || 'LEAD', valueKes ?? null, paymentRef || null, leadId || null, customerId || null, JSON.stringify(metadata || {})])
    return NextResponse.json({ conversion: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}