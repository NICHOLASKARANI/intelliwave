export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "res_protocol" WHERE "organizationId" = $1 ORDER BY name, version DESC LIMIT 200`, [session.organizationId])
    return NextResponse.json({ protocols: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { code, name, version, category, owner, description, documentUrl, notes } = b || {}
    if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "res_protocol"
       (id, "organizationId", code, name, version, category, owner, description, "documentUrl", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'DRAFT',$10,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, code || null, name, version || '1.0',
       category || null, owner || null, description || null, documentUrl || null, notes || null])
    return NextResponse.json({ protocol: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}