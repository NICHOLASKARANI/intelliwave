export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['m."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`m.status = $${params.length}`) }

    const res = await pool.query(
      `SELECT m.*, p.title AS "propertyTitle", p.address AS "propertyAddress"
       FROM "PropMaintenanceRequest" m LEFT JOIN "PropProperty" p ON p.id = m."propertyId"
       WHERE ${where.join(' AND ')}
       ORDER BY m."reportedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ requests: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { propertyId, title, description, category, priority, reportedBy, notes } = body || {}
    if (!propertyId || !title) return NextResponse.json({ error: 'propertyId and title required' }, { status: 400 })

    const today = new Date()
    const year = today.getFullYear()
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "PropMaintenanceRequest" WHERE "organizationId" = $1 AND "requestNumber" LIKE $2`,
      [session.organizationId, `MNT-${year}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const requestNumber = `MNT-${year}-${seq}`

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "PropMaintenanceRequest"
       (id, "organizationId", "requestNumber", "propertyId", title, description, category, priority, status, "reportedBy", notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'OPEN',$9,$10,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, requestNumber, propertyId, title, description || null, category || 'GENERAL',
       priority || 'NORMAL', reportedBy || null, notes || null])
    return NextResponse.json({ request: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[maint POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}