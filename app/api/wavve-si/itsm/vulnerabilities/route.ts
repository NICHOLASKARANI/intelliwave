export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT v.*, (
        SELECT COUNT(*)::int FROM "itsm_asset_vulnerability" av WHERE av."vulnerabilityId" = v.id AND av.status = 'AFFECTED'
      ) AS "affectedAssets"
       FROM "itsm_vulnerability" v WHERE v."organizationId" = $1
       ORDER BY CASE v.severity WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 ELSE 4 END, v."discoveredAt" DESC
       LIMIT 300`, [session.organizationId])
    return NextResponse.json({ vulnerabilities: res.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { cveId, title, description, severity, cvssScore, category, discoveredBy, remediationPlan } = b || {}
    if (!title) return NextResponse.json({ error: 'title required' }, { status: 400 })
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "itsm_vulnerability"
       (id, "organizationId", "cveId", title, description, severity, "cvssScore", category,
        "discoveredBy", status, "remediationPlan", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'OPEN',$10,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, cveId || null, title, description || null, severity || 'MEDIUM',
       cvssScore != null ? Number(cvssScore) : null, category || null, discoveredBy || null, remediationPlan || null])
    return NextResponse.json({ vulnerability: res.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { id, status } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = ['status = $1']
    const vals: any[] = [status]
    if (status === 'REMEDIATED') sets.push(`"remediatedAt" = NOW()`)
    sets.push(`"updatedAt" = NOW()`)
    vals.push(id, session.organizationId)
    const r = await pool.query(
      `UPDATE "itsm_vulnerability" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length} RETURNING *`, vals)
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ vulnerability: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}