export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "itsm_runbook" WHERE "organizationId" = $1 ORDER BY title, version DESC LIMIT 200`, [session.organizationId])
    return NextResponse.json({ runbooks: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { code, title, category, description, steps, owner, version } = b || {}
    if (!title) return NextResponse.json({ error: 'title required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "itsm_runbook"
       (id, "organizationId", code, title, category, description, steps, owner, version, status, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'DRAFT',NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, code || null, title, category || 'INCIDENT_RESPONSE',
       description || null, steps || null, owner || null, version || '1.0'])
    return NextResponse.json({ runbook: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}