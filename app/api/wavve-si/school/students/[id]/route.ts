export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT s.*, c."className" AS "className"
       FROM "SchoolStudent" s LEFT JOIN "SchoolClass" c ON c.id = s."classId"
       WHERE s.id = $1 AND s."organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const resultsRes = await pool.query(
      `SELECT r.*, e."examName" AS "examName"
       FROM "SchoolExamResult" r LEFT JOIN "SchoolExam" e ON e.id = r."examId"
       WHERE r."studentId" = $1 ORDER BY r."createdAt" DESC LIMIT 50`, [params.id])
    return NextResponse.json({ student: res.rows[0], results: resultsRes.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const allowed = ['fullName','gender','dateOfBirth','classId','guardianName','guardianPhone','guardianEmail','address','status','notes']
    const sets: string[] = []; const vals: any[] = []
    for (const k of allowed) {
      if (body[k] !== undefined) {
        const col = k === 'dateOfBirth' ? `"${k}" = $${vals.length + 1}::timestamp` : `"${k}" = $${vals.length + 1}`
        vals.push(body[k]); sets.push(col)
      }
    }
    if (sets.length === 0) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)
    const res = await pool.query(
      `UPDATE "SchoolStudent" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ student: res.rows[0] })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `UPDATE "SchoolStudent" SET status = 'INACTIVE', "updatedAt" = NOW() WHERE id = $1 AND "organizationId" = $2 RETURNING id`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}