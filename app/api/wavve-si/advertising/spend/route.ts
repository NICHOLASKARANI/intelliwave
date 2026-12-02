export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const campaignId = req.nextUrl.searchParams.get('campaignId')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (campaignId) { params.push(campaignId); where.push(`"campaignId"=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "AdSpend" WHERE ${where.join(' AND ')} ORDER BY "spendDate" DESC LIMIT 500`, params)
  return NextResponse.json({ spends: r.rows })
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { campaignId, amountKes, impressions, clicks, channel, notes, spendDate } = b || {}
    if (!campaignId || amountKes == null) return NextResponse.json({ error: 'campaignId and amountKes required' }, { status: 400 })
    const camp = await pool.query(`SELECT id FROM "AdCampaign" WHERE id=$1 AND "organizationId"=$2`, [campaignId, s.organizationId])
    if (camp.rows.length === 0) return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AdSpend" (id,"organizationId","campaignId","spendDate","amountKes",impressions,clicks,channel,notes,"createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW()) RETURNING *`,
      [id, s.organizationId, campaignId, spendDate || new Date(), Number(amountKes),
       Number(impressions || 0), Number(clicks || 0), channel || null, notes || null])
    return NextResponse.json({ spend: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}