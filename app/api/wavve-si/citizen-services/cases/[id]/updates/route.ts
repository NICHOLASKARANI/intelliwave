export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { updateType, content, oldStatus, newStatus } = body || {}
    if (!content) return NextResponse.json({ error: 'content required' }, { status: 400 })

    const caseRes = await pool.query(`SELECT id FROM "SvcCase" WHERE id = $1 AND "organizationId" = $2`, [params.id, session.organizationId])
    if (caseRes.rows.length === 0) return NextResponse.json({ error: 'Case not found' }, { status: 404 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "SvcCaseUpdate" (id, "organizationId", "caseId", "updateType", content, "oldStatus", "newStatus", "createdBy", "createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW()) RETURNING *`,
      [id, session.organizationId, params.id, updateType || 'NOTE', content, oldStatus || null, newStatus || null, session.userId])
    return NextResponse.json({ update: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[case update POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}