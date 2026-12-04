export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT e.*, c."className" AS "className"
       FROM "SchoolExam" e LEFT JOIN "SchoolClass" c ON c.id = e."classId"
       WHERE e.id = $1 AND e."organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const resultsRes = await pool.query(
      `SELECT r.*, s."fullName" AS "studentName", s."admissionNumber" AS "admissionNumber"
       FROM "SchoolExamResult" r LEFT JOIN "SchoolStudent" s ON s.id = r."studentId"
       WHERE r."examId" = $1 ORDER BY s."fullName", r."subjectName"`, [params.id])
    return NextResponse.json({ exam: res.rows[0], results: resultsRes.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { status, notes, examName, startDate, endDate } = body || {}
    const sets: string[] = []; const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (examName) { vals.push(examName); sets.push(`"examName" = $${vals.length}`) }
    if (startDate !== undefined) { vals.push(startDate); sets.push(`"startDate" = $${vals.length}::timestamp`) }
    if (endDate !== undefined) { vals.push(endDate); sets.push(`"endDate" = $${vals.length}::timestamp`) }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)
    const res = await pool.query(
      `UPDATE "SchoolExam" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ exam: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { studentId, subjectId, subjectName, marksObtained, totalMarks, grade, remarks } = body || {}
    if (!studentId || !subjectName) return NextResponse.json({ error: 'studentId and subjectName required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "SchoolExamResult"
       (id, "organizationId", "examId", "studentId", "subjectId", "subjectName", "marksObtained", "totalMarks", grade, remarks, "recordedBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, params.id, studentId, subjectId || null, subjectName,
       marksObtained || null, totalMarks || null, grade || null, remarks || null, session.userId])
    return NextResponse.json({ result: res.rows[0] }, { status: 201 })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}