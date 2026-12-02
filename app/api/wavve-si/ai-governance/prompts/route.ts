export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const modelId = req.nextUrl.searchParams.get('modelId'); const flagged = req.nextUrl.searchParams.get('flagged')
  const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
  if (modelId) { params.push(modelId); where.push(`"modelId"=$${params.length}`) }
  if (flagged === 'true' || flagged === 'false') { params.push(flagged === 'true'); where.push(`flagged=$${params.length}`) }
  const r = await pool.query(`SELECT * FROM "AiPromptLog" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 300`, params)
  return NextResponse.json({ prompts: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { modelId, promptPreview, responseSummary, tokensIn, tokensOut, costKes, flagged, flagReason } = b || {}
    if (!modelId || !promptPreview) return NextResponse.json({ error: 'modelId and promptPreview required' }, { status: 400 })
    const m = await pool.query(`SELECT id FROM "AiModel" WHERE id=$1 AND "organizationId"=$2`, [modelId, s.organizationId])
    if (m.rows.length === 0) return NextResponse.json({ error: 'Model not found' }, { status: 404 })
    const hash = require('crypto').createHash('sha256').update(promptPreview).digest('hex').slice(0, 16)
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AiPromptLog"
       (id,"organizationId","modelId","promptHash","promptPreview","responseSummary","tokensIn","tokensOut","costKes",flagged,"flagReason","userId","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW()) RETURNING *`,
      [id, s.organizationId, modelId, hash, promptPreview, responseSummary || null,
       tokensIn ?? 0, tokensOut ?? 0, costKes ?? null, flagged === true, flagReason || null, s.userId])
    return NextResponse.json({ prompt: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}