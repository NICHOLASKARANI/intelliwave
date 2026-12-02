export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const modelId = req.nextUrl.searchParams.get('modelId')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (modelId) { params.push(modelId); where.push(`"modelId"=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "AiEvaluation" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 200`, params)
  return NextResponse.json({ evaluations: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { modelId, name, description, evalType, metric, threshold } = b || {}
    if (!modelId || !name) return NextResponse.json({ error: 'modelId and name required' }, { status: 400 })
    const m = await pool.query(`SELECT id FROM "AiModel" WHERE id=$1 AND "organizationId"=$2`, [modelId, s.organizationId])
    if (m.rows.length === 0) return NextResponse.json({ error: 'Model not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AiEvaluation" (id,"organizationId","modelId",name,description,"evalType",metric,threshold,status,"createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'ACTIVE',NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, modelId, name, description || null, evalType || 'ACCURACY', metric || 'score', threshold ?? null])
    return NextResponse.json({ evaluation: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}