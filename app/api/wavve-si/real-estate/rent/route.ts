export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['p."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`p.status = $${params.length}`) }

    const res = await pool.query(
      `SELECT p.*, l."tenantName", l."leaseNumber", pr.title AS "propertyTitle"
       FROM "PropRentPayment" p
       LEFT JOIN "PropLease" l ON l.id = p."leaseId"
       LEFT JOIN "PropProperty" pr ON pr.id = l."propertyId"
       WHERE ${where.join(' AND ')}
       ORDER BY p."dueDate" DESC LIMIT 200`, params)
    return NextResponse.json({ payments: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { leaseId, period, amountDue, dueDate, notes } = body || {}
    if (!leaseId || !period || amountDue === undefined || !dueDate) {
      return NextResponse.json({ error: 'leaseId, period, amountDue, dueDate required' }, { status: 400 })
    }

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "PropRentPayment"
       (id, "organizationId", "leaseId", period, "amountDue", "amountPaid", currency, "dueDate", status, notes, "recordedBy", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,0,'KES',$6::timestamp,'PENDING',$7,$8,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, leaseId, period, amountDue, dueDate, notes || null, session.userId])
    return NextResponse.json({ payment: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[rent POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}