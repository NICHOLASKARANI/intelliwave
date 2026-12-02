export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const evaluationId = req.nextUrl.searchParams.get('evaluationId')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (evaluationId) { params.push(evaluationId); where.push(`"evaluationId"=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "AiEvalRun" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 300`, params)
  return NextResponse.json({ runs: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { evaluationId, result, inputSummary, costKes, durationMs, notes } = b || {}
    if (!evaluationId || result == null) return NextResponse.json({ error: 'evaluationId and result required' }, { status: 400 })
    const ev = await pool.query(`SELECT * FROM "AiEvaluation" WHERE id=$1 AND "organizationId"=$2`, [evaluationId, s.organizationId])
    if (ev.rows.length === 0) return NextResponse.json({ error: 'Evaluation not found' }, { status: 404 })
    const threshold = ev.rows[0].threshold
    const passed = threshold == null ? true : Number(result) >= Number(threshold)
    const seq = await pool.query(`SELECT COUNT(*)::int AS c FROM "AiEvalRun" WHERE "evaluationId"=$1`, [evaluationId])
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AiEvalRun" (id,"organizationId","evaluationId","runNumber","inputSummary",result,passed,"costKes","runBy","durationMs",notes,"createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW()) RETURNING *`,
      [id, s.organizationId, evaluationId, seq.rows[0].c + 1, inputSummary || null,
       Number(result), passed, costKes ?? null, s.userId, durationMs ?? null, notes || null])
    return NextResponse.json({ run: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}