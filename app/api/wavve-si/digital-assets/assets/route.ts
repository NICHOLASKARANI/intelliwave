export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status'); const mediaType = sp.get('mediaType'); const q = sp.get('q')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))
    const where = ['"organizationId" = $1']; const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (mediaType) { params.push(mediaType); where.push(`"mediaType" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(title ILIKE $${params.length} OR description ILIKE $${params.length})`) }
    const count = await pool.query(`SELECT COUNT(*)::int AS total FROM "MediaAsset" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rows = await pool.query(
      `SELECT a.*,
        (SELECT COUNT(*)::int FROM "MediaVersion" v WHERE v."assetId" = a.id) AS "versionCount",
        (SELECT COUNT(*)::int FROM "MediaLicense" l WHERE l."assetId" = a.id AND l.status='ACTIVE') AS "activeLicenses",
        (SELECT COUNT(*)::int FROM "MediaRight" r WHERE r."assetId" = a.id AND r.status='ACTIVE') AS "activeRights"
       FROM "MediaAsset" a WHERE ${where.join(' AND ')}
       ORDER BY a."updatedAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ assets: rows.rows, total: count.rows[0].total })
  } catch (e: any) { console.error('[assets GET]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { title, description, mediaType, mimeType, externalUrl, thumbnailUrl, sizeBytes, checksum, tags, collectionId, metadata } = b || {}
    if (!title || !externalUrl) return NextResponse.json({ error: 'title and externalUrl required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "MediaAsset"
       (id,"organizationId","collectionId",title,description,"mediaType","mimeType","externalUrl","thumbnailUrl",
        "sizeBytes",checksum,tags,status,"createdBy",metadata,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::text[],'ACTIVE',$13,$14::jsonb,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, collectionId || null, title, description || null,
       mediaType || 'IMAGE', mimeType || null, externalUrl, thumbnailUrl || null,
       sizeBytes ?? null, checksum || null, Array.isArray(tags) ? tags : [],
       s.userId, JSON.stringify(metadata || {})])
    return NextResponse.json({ asset: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[assets POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}