export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status'); const severity = req.nextUrl.searchParams.get('severity')
  const where = ['i."organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`i.status=$${params.length}`) }
  if (severity) { params.push(severity); where.push(`i.severity=$${params.length}`) }
  const r = await pool.query(
    `SELECT i.*, m.name AS "modelName" FROM "AiIncident" i LEFT JOIN "AiModel" m ON m.id = i."modelId"
     WHERE ${where.join(' AND ')} ORDER BY i."detectedAt" DESC LIMIT 200`, params)
  return NextResponse.json({ incidents: r.rows })
}
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { modelId, severity, title, description, category } = b || {}
    if (!modelId || !title) return NextResponse.json({ error: 'modelId and title required' }, { status: 400 })
    const m = await pool.query(`SELECT id FROM "AiModel" WHERE id=$1 AND "organizationId"=$2`, [modelId, s.organizationId])
    if (m.rows.length === 0) return NextResponse.json({ error: 'Model not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AiIncident" (id,"organizationId","modelId",severity,title,description,category,status,"detectedAt","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,'OPEN',NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, modelId, severity || 'WARNING', title, description || null, category || 'OTHER'])
    return NextResponse.json({ incident: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}
export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id, status, resolution } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = [`status = $3`]; const vals: any[] = [id, s.organizationId, status]
    if (resolution) { vals.push(resolution); sets.push(`resolution = $${vals.length}`) }
    if (['RESOLVED','DISMISSED'].includes(status)) { sets.push(`"resolvedAt" = NOW()`); sets.push(`"resolvedBy" = $${vals.push(s.userId)}`) }
    const r = await pool.query(`UPDATE "AiIncident" SET ${sets.join(', ')} WHERE id=$1 AND "organizationId"=$2 RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ incident: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}