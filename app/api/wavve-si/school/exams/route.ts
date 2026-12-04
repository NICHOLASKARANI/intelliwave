export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['e."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`e.status = $${params.length}`) }

    const res = await pool.query(
      `SELECT e.*, c."className" AS "className",
              (SELECT COUNT(*) FROM "SchoolExamResult" r WHERE r."examId" = e.id)::int AS "resultCount"
       FROM "SchoolExam" e LEFT JOIN "SchoolClass" c ON c.id = e."classId"
       WHERE ${where.join(' AND ')}
       ORDER BY e."createdAt" DESC LIMIT 100`, params)
    return NextResponse.json({ exams: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { examName, examType, classId, term, year, startDate, endDate, notes } = body || {}
    if (!examName) return NextResponse.json({ error: 'examName required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "SchoolExam"
       (id, "organizationId", "examName", "examType", "classId", term, year, "startDate", "endDate", status, notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::timestamp,$9::timestamp,'SCHEDULED',$10,$11,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, examName, examType || 'TERMLY', classId || null, term || null,
       year ? parseInt(year) : null, startDate || null, endDate || null, notes || null, session.userId])
    return NextResponse.json({ exam: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[exam POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}