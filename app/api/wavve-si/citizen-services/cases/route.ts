export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const q = sp.get('q')
    const status = sp.get('status')
    const caseType = sp.get('caseType')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))

    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    if (caseType) { params.push(caseType); where.push(`"caseType" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(title ILIKE $${params.length} OR "applicantName" ILIKE $${params.length} OR "caseNumber" ILIKE $${params.length})`) }

    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM "SvcCase" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rowsRes = await pool.query(
      `SELECT * FROM "SvcCase" WHERE ${where.join(' AND ')}
       ORDER BY "createdAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ cases: rowsRes.rows, total: countRes.rows[0].total })
  } catch (error: any) {
    console.error('[case GET]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { caseType, title, description, applicantName, applicantPhone, applicantEmail, applicantIdNumber, applicantAddress, department, assignedTo, assignedToName, priority, slaHours, dueAt, notes } = body || {}
    if (!title || !applicantName) return NextResponse.json({ error: 'title and applicantName required' }, { status: 400 })

    const today = new Date()
    const year = today.getFullYear()
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "SvcCase" WHERE "organizationId" = $1 AND "caseNumber" LIKE $2`,
      [session.organizationId, `SVC-${year}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(5, '0')
    const caseNumber = `SVC-${year}-${seq}`

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "SvcCase"
       (id, "organizationId", "caseNumber", "caseType", title, description, "applicantName", "applicantPhone", "applicantEmail", "applicantIdNumber", "applicantAddress",
        department, "assignedTo", "assignedToName", priority, status, "slaHours", "dueAt", notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'PENDING',$16,$17::timestamp,$18,$19,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, caseNumber, caseType || 'PERMIT', title, description || null,
       applicantName, applicantPhone || null, applicantEmail || null, applicantIdNumber || null, applicantAddress || null,
       department || null, assignedTo || null, assignedToName || null, priority || 'NORMAL',
       slaHours ? parseInt(slaHours) : null, dueAt || null, notes || null, session.userId])
    return NextResponse.json({ case: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[case POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}