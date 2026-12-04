export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT c.*, (SELECT COUNT(*) FROM "SchoolStudent" s WHERE s."classId" = c.id AND s.status = 'ACTIVE')::int AS "studentCount"
       FROM "SchoolClass" c WHERE c."organizationId" = $1
       ORDER BY c."classLevel", c."className"`, [session.organizationId])
    return NextResponse.json({ classes: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { className, classLevel, stream, classTeacherName, capacity, notes } = body || {}
    if (!className) return NextResponse.json({ error: 'className required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "SchoolClass"
       (id, "organizationId", "className", "classLevel", stream, "classTeacherName", capacity, status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,'ACTIVE',$8,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, className, classLevel || null, stream || null, classTeacherName || null, capacity || 0, notes || null])
    return NextResponse.json({ class: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[class POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}