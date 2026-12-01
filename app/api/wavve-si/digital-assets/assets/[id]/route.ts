export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const a = await pool.query(`SELECT * FROM "MediaAsset" WHERE id=$1 AND "organizationId"=$2`, [params.id, s.organizationId])
    if (a.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const versions = await pool.query(`SELECT * FROM "MediaVersion" WHERE "assetId"=$1 ORDER BY "createdAt" DESC`, [params.id])
    const licenses = await pool.query(`SELECT * FROM "MediaLicense" WHERE "assetId"=$1 ORDER BY "createdAt" DESC`, [params.id])
    const rights = await pool.query(`SELECT * FROM "MediaRight" WHERE "assetId"=$1 ORDER BY "createdAt" DESC`, [params.id])
    return NextResponse.json({ asset: a.rows[0], versions: versions.rows, licenses: licenses.rows, rights: rights.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const sets: string[] = []; const vals: any[] = []
    for (const f of ['title','description','mediaType','mimeType','externalUrl','thumbnailUrl','checksum','status','collectionId']) {
      if (b[f] !== undefined) { vals.push(b[f]); sets.push(`"${f}" = $${vals.length}`) }
    }
    if (b.sizeBytes !== undefined) { vals.push(b.sizeBytes); sets.push(`"sizeBytes" = $${vals.length}`) }
    if (b.tags !== undefined) { vals.push(Array.isArray(b.tags) ? b.tags : []); sets.push(`tags = $${vals.length}::text[]`) }
    if (b.metadata !== undefined) { vals.push(JSON.stringify(b.metadata)); sets.push(`metadata = $${vals.length}::jsonb`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(s.organizationId)
    const r = await pool.query(`UPDATE "MediaAsset" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ asset: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const active = await pool.query(`SELECT COUNT(*)::int AS c FROM "MediaLicense" WHERE "assetId"=$1 AND status='ACTIVE'`, [params.id])
    if (active.rows[0].c > 0) return NextResponse.json({ error: 'Cannot delete: active licenses exist. Archive instead.' }, { status: 409 })
    const r = await pool.query(`DELETE FROM "MediaAsset" WHERE id=$1 AND "organizationId"=$2 RETURNING id`, [params.id, s.organizationId])
    if (r.rowCount === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ deleted: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}