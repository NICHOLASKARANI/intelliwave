export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT c.*, d."fileName", d."originalName" AS "documentName"
       FROM "doc_access_control" c
       JOIN "Document" d ON d.id = c."documentId"
       WHERE c."organizationId" = $1 ORDER BY c."createdAt" DESC LIMIT 300`, [session.organizationId])
    return NextResponse.json({ controls: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { documentId, subjectType, subjectId, subjectName, permission, expiresAt, notes } = b || {}
    if (!documentId || !subjectId) return NextResponse.json({ error: 'documentId and subjectId required' }, { status: 400 })
    const doc = await pool.query(`SELECT id FROM "Document" WHERE id = $1 AND "organizationId" = $2`, [documentId, session.organizationId])
    if (!doc.rows.length) return NextResponse.json({ error: 'Document not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "doc_access_control"
       (id, "organizationId", "documentId", "subjectType", "subjectId", "subjectName", permission,
        "grantedBy", "expiresAt", notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, documentId, subjectType || 'USER', subjectId, subjectName || null,
       permission || 'VIEW', session.userId, expiresAt || null, notes || null])
    return NextResponse.json({ control: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const id = req.nextUrl.searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    await pool.query(`DELETE FROM "doc_access_control" WHERE id = $1 AND "organizationId" = $2`, [id, session.organizationId])
    return NextResponse.json({ ok: true })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}