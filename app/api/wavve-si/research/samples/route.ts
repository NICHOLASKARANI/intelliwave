export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const projectId = req.nextUrl.searchParams.get('projectId') || ''
    const where = ['s."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (projectId) { params.push(projectId); where.push(`s."projectId" = $${params.length}`) }
    const res = await pool.query(
      `SELECT s.*, p.title AS "projectTitle",
              (SELECT COUNT(*)::int FROM "res_test" t WHERE t."sampleId" = s.id) AS "testCount"
       FROM "res_sample" s LEFT JOIN "res_project" p ON p.id = s."projectId"
       WHERE ${where.join(' AND ')} ORDER BY s."collectedAt" DESC LIMIT 300`, params)
    return NextResponse.json({ samples: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { projectId, sampleCode, sampleType, description, collectedBy, location, storageLocation, notes } = b || {}
    if (!sampleCode || !sampleType) return NextResponse.json({ error: 'sampleCode and sampleType required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "res_sample"
       (id, "organizationId", "projectId", "sampleCode", "sampleType", description, "collectedBy",
        location, "storageLocation", status, notes, "collectedAt", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'AVAILABLE',$10,NOW(),NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, projectId || null, sampleCode, sampleType, description || null,
       collectedBy || null, location || null, storageLocation || null, notes || null])
    return NextResponse.json({ sample: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}