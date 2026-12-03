export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT p.*, (
        SELECT COUNT(*)::int FROM "doc_retention_assignment" a WHERE a."policyId" = p.id AND a.status = 'ACTIVE'
      ) AS "activeAssignments"
       FROM "doc_retention_policy" p WHERE p."organizationId" = $1
       ORDER BY p."createdAt" DESC LIMIT 200`, [session.organizationId])
    return NextResponse.json({ policies: res.rows })
  } catch (e: any) {
    console.error('[docrec policies GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { code, name, description, retentionMonths, dispositionAction, legalHold, notes } = b || {}
    if (!code || !name || retentionMonths == null) return NextResponse.json({ error: 'code, name, retentionMonths required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "doc_retention_policy"
       (id, "organizationId", code, name, description, "retentionMonths", "dispositionAction", "legalHold", notes, "isActive", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,TRUE,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, code, name, description || null,
       Number(retentionMonths), dispositionAction || 'ARCHIVE', !!legalHold, notes || null])
    return NextResponse.json({ policy: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[docrec policies POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}