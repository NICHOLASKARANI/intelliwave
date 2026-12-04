export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['l."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`l.status = $${params.length}`) }

    const res = await pool.query(
      `SELECT l.*, p.title AS "propertyTitle", p.address AS "propertyAddress"
       FROM "PropLease" l LEFT JOIN "PropProperty" p ON p.id = l."propertyId"
       WHERE ${where.join(' AND ')}
       ORDER BY l."createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ leases: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { propertyId, tenantName, tenantPhone, tenantEmail, tenantIdNumber, monthlyRent, currency, depositAmount, startDate, endDate, paymentDayOfMonth, notes } = body || {}
    if (!propertyId || !tenantName || monthlyRent === undefined || !startDate) {
      return NextResponse.json({ error: 'propertyId, tenantName, monthlyRent, startDate required' }, { status: 400 })
    }

    const today = new Date()
    const year = today.getFullYear()
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "PropLease" WHERE "organizationId" = $1 AND "leaseNumber" LIKE $2`,
      [session.organizationId, `LSE-${year}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const leaseNumber = `LSE-${year}-${seq}`

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "PropLease"
       (id, "organizationId", "leaseNumber", "propertyId", "tenantName", "tenantPhone", "tenantEmail", "tenantIdNumber",
        "monthlyRent", currency, "depositAmount", "startDate", "endDate", "paymentDayOfMonth", status, notes, "createdBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::timestamp,$13::timestamp,$14,'ACTIVE',$15,$16,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, leaseNumber, propertyId, tenantName, tenantPhone || null, tenantEmail || null, tenantIdNumber || null,
       monthlyRent, currency || 'KES', depositAmount || null, startDate, endDate || null, paymentDayOfMonth || 1, notes || null, session.userId])
    return NextResponse.json({ lease: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[lease POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}