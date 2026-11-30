export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "WorkflowForm" WHERE "organizationId" = $1
       ORDER BY "updatedAt" DESC LIMIT 200`, [s.organizationId])
    return NextResponse.json({ forms: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { name, description, schema } = body || {}
    if (!name || !name.trim()) return NextResponse.json({ error: 'name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "WorkflowForm"
       (id, "organizationId", name, description, schema, status, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5::jsonb,'ACTIVE',$6,NOW(),NOW()) RETURNING *`,
      [id, s.organizationId, name.trim(), description || null,
       JSON.stringify(schema || { fields: [] }), s.userId])
    return NextResponse.json({ form: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[form POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}