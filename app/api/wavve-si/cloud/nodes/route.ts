export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status'); const provider = sp.get('provider'); const q = sp.get('q')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))
    const where = ['"organizationId" = $1']; const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (provider) { params.push(provider); where.push(`provider = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR code ILIKE $${params.length} OR "ipAddress" ILIKE $${params.length})`) }
    const count = await pool.query(`SELECT COUNT(*)::int AS total FROM "ComputeNode" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rows = await pool.query(
      `SELECT n.*,
        (SELECT COUNT(*)::int FROM "StorageVolume" v WHERE v."nodeId"=n.id) AS "volumeCount",
        (SELECT COUNT(*)::int FROM "IncidentRecord" i WHERE i."nodeId"=n.id AND i.status='OPEN') AS "openIncidents"
       FROM "ComputeNode" n WHERE ${where.join(' AND ')}
       ORDER BY n."updatedAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ nodes: rows.rows, total: count.rows[0].total })
  } catch (e: any) { console.error('[cloud GET]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { code, name, description, provider, region, instanceType, cpuCores, memoryGb, diskGb, ipAddress, costKesMonth, tags, metadata } = b || {}
    if (!code || !name) return NextResponse.json({ error: 'code and name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "ComputeNode"
       (id,"organizationId",code,name,description,provider,region,"instanceType","cpuCores","memoryGb","diskGb","ipAddress",status,"costKesMonth",tags,metadata,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'ACTIVE',$13,$14::text[],$15::jsonb,$16,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, code.trim(), name.trim(), description || null,
       provider || 'ON_PREM', region || null, instanceType || null,
       cpuCores ?? null, memoryGb ?? null, diskGb ?? null, ipAddress || null,
       costKesMonth ?? null, Array.isArray(tags) ? tags : [],
       JSON.stringify(metadata || {}), s.userId])
    return NextResponse.json({ node: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[cloud POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}