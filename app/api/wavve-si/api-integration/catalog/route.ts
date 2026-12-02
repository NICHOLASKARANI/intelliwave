export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status'); const category = sp.get('category'); const q = sp.get('q')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))
    const where = ['"organizationId" = $1']; const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (category) { params.push(category); where.push(`category = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR code ILIKE $${params.length})`) }
    const count = await pool.query(`SELECT COUNT(*)::int AS total FROM "ApiCatalogEntry" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rows = await pool.query(
      `SELECT a.*,
        (SELECT COUNT(*)::int FROM "ApiEndpoint" e WHERE e."catalogId"=a.id) AS "endpointCount",
        (SELECT COUNT(*)::int FROM "ApiCredential" c WHERE c."catalogId"=a.id AND c.status='ACTIVE') AS "activeCredentials",
        (SELECT COUNT(*)::int FROM "ApiCallLog" l WHERE l."catalogId"=a.id) AS "callCount"
       FROM "ApiCatalogEntry" a WHERE ${where.join(' AND ')}
       ORDER BY a."updatedAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ entries: rows.rows, total: count.rows[0].total })
  } catch (e: any) { console.error('[api GET]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { code, name, description, baseUrl, docsUrl, authType, category, metadata } = b || {}
    if (!code || !name || !baseUrl) return NextResponse.json({ error: 'code, name, baseUrl required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "ApiCatalogEntry"
       (id,"organizationId",code,name,description,"baseUrl","docsUrl","authType",category,status,metadata,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'ACTIVE',$10::jsonb,$11,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, code.trim(), name.trim(), description || null, baseUrl.trim(), docsUrl || null,
       authType || 'BEARER', category || 'GENERAL', JSON.stringify(metadata || {}), s.userId])
    return NextResponse.json({ entry: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[api POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}