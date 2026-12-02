export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status'); const channel = sp.get('channel'); const q = sp.get('q')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))
    const where = ['"organizationId" = $1']; const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (channel) { params.push(channel); where.push(`channel = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR code ILIKE $${params.length})`) }
    const count = await pool.query(`SELECT COUNT(*)::int AS total FROM "AdCampaign" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rows = await pool.query(
      `SELECT c.*,
        (SELECT COALESCE(SUM("amountKes"),0) FROM "AdSpend" WHERE "campaignId" = c.id) AS "spentKes",
        (SELECT COUNT(*)::int FROM "AdConversion" WHERE "campaignId" = c.id) AS "conversions",
        (SELECT COALESCE(SUM("valueKes"),0) FROM "AdConversion" WHERE "campaignId" = c.id) AS "conversionValueKes"
       FROM "AdCampaign" c WHERE ${where.join(' AND ')}
       ORDER BY c."updatedAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ campaigns: rows.rows, total: count.rows[0].total })
  } catch (e: any) { console.error('[ads GET]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { code, name, objective, channel, budgetKes, startDate, endDate, targetAudience, location, notes, metadata } = b || {}
    if (!code || !name) return NextResponse.json({ error: 'code and name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AdCampaign"
       (id,"organizationId",code,name,objective,channel,status,"budgetKes","startDate","endDate","targetAudience",location,notes,"createdBy",metadata,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,'DRAFT',$7,$8,$9,$10,$11,$12,$13,$14::jsonb,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, code.trim(), name.trim(),
       objective || 'AWARENESS', channel || 'MULTI', budgetKes ?? 0,
       startDate || null, endDate || null, targetAudience || null, location || null,
       notes || null, s.userId, JSON.stringify(metadata || {})])
    return NextResponse.json({ campaign: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[ads POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}