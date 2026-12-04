export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "SchoolSubject" WHERE "organizationId" = $1 ORDER BY "subjectName"`, [session.organizationId])
    return NextResponse.json({ subjects: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { subjectCode, subjectName, department, classLevel, notes } = body || {}
    if (!subjectName) return NextResponse.json({ error: 'subjectName required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "SchoolSubject"
       (id, "organizationId", "subjectCode", "subjectName", department, "classLevel", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,'ACTIVE',$7,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, subjectCode || null, subjectName, department || null, classLevel || null, notes || null])
    return NextResponse.json({ subject: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[subject POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}