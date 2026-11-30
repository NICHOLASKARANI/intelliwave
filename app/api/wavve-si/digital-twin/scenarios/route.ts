export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const twinId = req.nextUrl.searchParams.get('twinId')
    const where = ['"organizationId"=$1']; const params: any[] = [s.organizationId]
    if (twinId) { params.push(twinId); where.push(`"twinId"=$${params.length}`) }
    const r = await pool.query(`SELECT * FROM "TwinScenario" WHERE ${where.join(' AND ')} ORDER BY "createdAt" DESC LIMIT 100`, params)
    return NextResponse.json({ scenarios: r.rows })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req)
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { twinId, name, description, changes, costDeltaKes } = body || {}
    if (!twinId || !name) return NextResponse.json({ error: 'twinId and name required' }, { status: 400 })
    const twin = await pool.query(`SELECT id FROM "DigitalTwin" WHERE id=$1 AND "organizationId"=$2`, [twinId, s.organizationId])
    if (twin.rows.length === 0) return NextResponse.json({ error: 'Twin not found' }, { status: 404 })
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "TwinScenario" (id,"organizationId","twinId",name,description,changes,"costDeltaKes","createdBy","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,NOW()) RETURNING *`,
      [id, s.organizationId, twinId, name, description || null,
       JSON.stringify(Array.isArray(changes) ? changes : []), costDeltaKes ?? null, s.userId])
    return NextResponse.json({ scenario: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}