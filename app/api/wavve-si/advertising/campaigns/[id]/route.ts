export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const c = await pool.query(`SELECT * FROM "AdCampaign" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (c.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const groups = await pool.query(`SELECT * FROM "AdGroup" WHERE "campaignId"=$1`, [params.id])
    const creatives = await pool.query(`SELECT * FROM "AdCreative" WHERE "campaignId"=$1`, [params.id])
    const spends = await pool.query(`SELECT * FROM "AdSpend" WHERE "campaignId"=$1 ORDER BY "spendDate" DESC LIMIT 30`, [params.id])
    const conversions = await pool.query(`SELECT * FROM "AdConversion" WHERE "campaignId"=$1 ORDER BY "attributedAt" DESC LIMIT 30`, [params.id])
    const placements = await pool.query(`SELECT * FROM "AdPlacement" WHERE "campaignId"=$1`, [params.id])
    return NextResponse.json({ campaign: c.rows[0], groups: groups.rows, creatives: creatives.rows, spends: spends.rows, conversions: conversions.rows, placements: placements.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const sets: string[] = []; const vals: any[] = []
    for (const f of ['name','objective','channel','status','startDate','endDate','targetAudience','location','notes']) {
      if (b[f] !== undefined) { vals.push(b[f]); sets.push(`"${f}" = $${vals.length}`) }
    }
    if (b.budgetKes !== undefined) { vals.push(b.budgetKes); sets.push(`"budgetKes" = $${vals.length}`) }
    if (b.metadata !== undefined) { vals.push(JSON.stringify(b.metadata)); sets.push(`metadata = $${vals.length}::jsonb`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "AdCampaign" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ campaign: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const r = await pool.query(`DELETE FROM "AdCampaign" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}