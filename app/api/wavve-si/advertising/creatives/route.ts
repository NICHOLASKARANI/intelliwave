export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { campaignId, name, creativeType, headline, body, externalUrl, thumbnailUrl } = b || {}
    if (!campaignId || !name) return NextResponse.json({ error: 'campaignId and name required' }, { status: 400 })
    const camp = await pool.query(`SELECT id FROM "AdCampaign" WHERE id=$1 AND "organizationId"=$2`, [campaignId, s.organizationId])
    if (camp.rows.length === 0) return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AdCreative" (id,"organizationId","campaignId",name,"creativeType",headline,body,"externalUrl","thumbnailUrl",status,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'ACTIVE',NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, campaignId, name, creativeType || 'IMAGE', headline || null, body || null, externalUrl || null, thumbnailUrl || null])
    return NextResponse.json({ creative: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}