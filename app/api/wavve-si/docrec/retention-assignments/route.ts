export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const where = ['a."organizationId" = $1']
    const params: any[] = [session.organizationId]
    const res = await pool.query(
      `SELECT a.*, d."fileName", d."originalName" AS "documentName",
              p.name AS "policyName", p."retentionMonths"
       FROM "doc_retention_assignment" a
       JOIN "Document" d ON d.id = a."documentId"
       JOIN "doc_retention_policy" p ON p.id = a."policyId"
       WHERE ${where.join(' AND ')} ORDER BY a."createdAt" DESC LIMIT 300`, params)
    return NextResponse.json({ assignments: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { documentId, policyId, retainUntil, notes } = b || {}
    if (!documentId || !policyId) return NextResponse.json({ error: 'documentId and policyId required' }, { status: 400 })
    // Verify document + policy belong to tenant
    const doc = await pool.query(`SELECT id FROM "Document" WHERE id = $1 AND "organizationId" = $2`, [documentId, session.organizationId])
    if (!doc.rows.length) return NextResponse.json({ error: 'Document not found' }, { status: 404 })
    const pol = await pool.query(`SELECT id, "retentionMonths" FROM "doc_retention_policy" WHERE id = $1 AND "organizationId" = $2`, [policyId, session.organizationId])
    if (!pol.rows.length) return NextResponse.json({ error: 'Policy not found' }, { status: 404 })
    // If retainUntil not given, compute from policy's retentionMonths
    let finalRetain = retainUntil || null
    if (!finalRetain) {
      const months = Number(pol.rows[0].retentionMonths) || 12
      const d = new Date(); d.setMonth(d.getMonth() + months)
      finalRetain = d.toISOString()
    }
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "doc_retention_assignment"
       (id, "organizationId", "documentId", "policyId", "retainUntil", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,'ACTIVE',$6,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, documentId, policyId, finalRetain, notes || null])
    return NextResponse.json({ assignment: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[docrec assignments POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, status, legalHold, legalHoldReason } = b || {}
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    const sets: string[] = []
    const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`); if (status === 'DISPOSED') { sets.push(`"disposedAt" = NOW()`) } }
    if (legalHold !== undefined) { vals.push(!!legalHold); sets.push(`"legalHold" = $${vals.length}`) }
    if (legalHoldReason !== undefined) { vals.push(legalHoldReason); sets.push(`"legalHoldReason" = $${vals.length}`) }
    if (!sets.length) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(id, session.organizationId)
    const r = await pool.query(
      `UPDATE "doc_retention_assignment" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ assignment: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}