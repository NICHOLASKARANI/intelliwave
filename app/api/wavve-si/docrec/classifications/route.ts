export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT c.*, p.name AS "policyName"
       FROM "doc_classification" c
       LEFT JOIN "doc_retention_policy" p ON p.id = c."retentionPolicyId"
       WHERE c."organizationId" = $1 ORDER BY c.name LIMIT 200`, [session.organizationId])
    return NextResponse.json({ classifications: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { name, sensitivity, description, retentionPolicyId, notes } = b || {}
    if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "doc_classification"
       (id, "organizationId", name, sensitivity, description, "retentionPolicyId", "isActive", notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,TRUE,$7,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, name, sensitivity || 'INTERNAL', description || null,
       retentionPolicyId || null, notes || null])
    return NextResponse.json({ classification: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}