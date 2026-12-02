export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const status = sp.get('status'); const modelType = sp.get('modelType'); const riskLevel = sp.get('riskLevel'); const q = sp.get('q')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))
    const where = ['"organizationId" = $1']; const params: any[] = [s.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (modelType) { params.push(modelType); where.push(`"modelType" = $${params.length}`) }
    if (riskLevel) { params.push(riskLevel); where.push(`"riskLevel" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR code ILIKE $${params.length})`) }
    const count = await pool.query(`SELECT COUNT(*)::int AS total FROM "AiModel" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rows = await pool.query(
      `SELECT m.*,
        (SELECT COUNT(*)::int FROM "AiModelVersion" v WHERE v."modelId"=m.id) AS "versionCount",
        (SELECT COUNT(*)::int FROM "AiEvaluation" e WHERE e."modelId"=m.id) AS "evalCount",
        (SELECT COUNT(*)::int FROM "AiIncident" i WHERE i."modelId"=m.id AND i.status='OPEN') AS "openIncidents"
       FROM "AiModel" m WHERE ${where.join(' AND ')}
       ORDER BY m."updatedAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ models: rows.rows, total: count.rows[0].total })
  } catch (e: any) { console.error('[ai GET]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { code, name, description, modelType, provider, riskLevel, owner, intendedUse, limitations, metadata } = b || {}
    if (!code || !name) return NextResponse.json({ error: 'code and name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AiModel"
       (id,"organizationId",code,name,description,"modelType",provider,status,"riskLevel",owner,"intendedUse",limitations,metadata,"createdBy","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE',$8,$9,$10,$11,$12::jsonb,$13,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, code.trim(), name.trim(), description || null,
       modelType || 'LLM', provider || 'INTERNAL', riskLevel || 'LOW',
       owner || null, intendedUse || null, limitations || null,
       JSON.stringify(metadata || {}), s.userId])
    return NextResponse.json({ model: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[ai POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}