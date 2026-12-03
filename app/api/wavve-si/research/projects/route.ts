export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const q = req.nextUrl.searchParams.get('q') || ''
    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (q) { params.push(`%${q}%`); where.push(`(title ILIKE $${params.length} OR code ILIKE $${params.length})`) }
    const res = await pool.query(
      `SELECT p.*, (
        SELECT COUNT(*)::int FROM "res_sample" s WHERE s."projectId" = p.id
      ) AS "sampleCount" FROM "res_project" p
       WHERE ${where.join(' AND ')} ORDER BY p."createdAt" DESC LIMIT 300`, params)
    return NextResponse.json({ projects: res.rows, total: res.rows.length })
  } catch (e: any) {
    console.error('[res projects GET]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { code, title, description, principalInvestigator, fundingSource, budget, startDate, endDate, notes } = b || {}
    if (!title) return NextResponse.json({ error: 'title required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "res_project"
       (id, "organizationId", code, title, description, "principalInvestigator", "fundingSource",
        budget, "startDate", "endDate", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'PLANNING',$11,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, code || null, title, description || null,
       principalInvestigator || null, fundingSource || null,
       budget != null ? Number(budget) : null, startDate || null, endDate || null, notes || null])
    return NextResponse.json({ project: res.rows[0] }, { status: 201 })
  } catch (e: any) {
    console.error('[res projects POST]', e?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}