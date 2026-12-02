export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'
export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { modelId, version, description, changeLog } = b || {}
    if (!modelId || !version) return NextResponse.json({ error: 'modelId and version required' }, { status: 400 })
    const m = await pool.query(`SELECT id FROM "AiModel" WHERE id=$1 AND "organizationId"=$2`, [modelId, s.organizationId])
    if (m.rows.length === 0) return NextResponse.json({ error: 'Model not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "AiModelVersion" (id,"organizationId","modelId",version,description,status,"changeLog","createdAt","updatedAt")
       VALUES ($1,$2,$3,$4,$5,'ACTIVE',$6,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, modelId, version, description || null, changeLog || null])
    return NextResponse.json({ version: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}