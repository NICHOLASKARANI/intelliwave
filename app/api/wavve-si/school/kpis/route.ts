export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const orgId = session.organizationId

    const [students, classes, subjects, exams, fees] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS c FROM "SchoolStudent" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "SchoolClass" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "SchoolSubject" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "SchoolExam" WHERE "organizationId" = $1`, [orgId]),
      pool.query(`SELECT COUNT(*)::int AS c FROM "SchoolFeeStructure" WHERE "organizationId" = $1 AND status = 'ACTIVE'`, [orgId]),
    ])

    return NextResponse.json({
      students: students.rows[0].c,
      classes: classes.rows[0].c,
      subjects: subjects.rows[0].c,
      exams: exams.rows[0].c,
      feeStructures: fees.rows[0].c,
    })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}