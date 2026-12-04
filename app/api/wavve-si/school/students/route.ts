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
    const classId = sp.get('classId')
    const status = sp.get('status')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))

    const where = ['s."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`s.status = $${params.length}`) }
    if (classId) { params.push(classId); where.push(`s."classId" = $${params.length}`) }
    if (q) { params.push(`%${q}%`); where.push(`(s."fullName" ILIKE $${params.length} OR s."admissionNumber" ILIKE $${params.length})`) }

    const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM "SchoolStudent" s WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rowsRes = await pool.query(
      `SELECT s.*, c."className" AS "className"
       FROM "SchoolStudent" s LEFT JOIN "SchoolClass" c ON c.id = s."classId"
       WHERE ${where.join(' AND ')}
       ORDER BY s."createdAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ students: rowsRes.rows, total: countRes.rows[0].total })
  } catch (error: any) {
    console.error('[student GET]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { fullName, gender, dateOfBirth, classId, guardianName, guardianPhone, guardianEmail, address, notes } = body || {}
    if (!fullName) return NextResponse.json({ error: 'fullName required' }, { status: 400 })

    const today = new Date()
    const year = today.getFullYear()
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "SchoolStudent" WHERE "organizationId" = $1 AND "admissionNumber" LIKE $2`,
      [session.organizationId, `STU-${year}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(5, '0')
    const admissionNumber = `STU-${year}-${seq}`

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "SchoolStudent"
       (id, "organizationId", "admissionNumber", "fullName", gender, "dateOfBirth", "classId",
        "guardianName", "guardianPhone", "guardianEmail", address, status, notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6::timestamp,$7,$8,$9,$10,$11,'ACTIVE',$12,$13,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, admissionNumber, fullName, gender || null, dateOfBirth || null, classId || null,
       guardianName || null, guardianPhone || null, guardianEmail || null, address || null, notes || null, session.userId])
    return NextResponse.json({ student: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[student POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}