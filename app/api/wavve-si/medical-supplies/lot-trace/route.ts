export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const batchNumber = sp.get('batchNumber')
    const patientId = sp.get('patientId')
    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (batchNumber) { params.push(`%${batchNumber}%`); where.push(`"batchNumber" ILIKE $${params.length}`) }
    if (patientId) { params.push(patientId); where.push(`"patientId" = $${params.length}`) }

    const res = await pool.query(
      `SELECT * FROM "LotTrace" WHERE ${where.join(' AND ')}
       ORDER BY "createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ traces: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { batchNumber, productId, productName, supplierId, supplierName, receivedAt, expiryDate, patientId, patientName, dispensedAt, dispensedBy, quantity, status, notes } = body || {}
    if (!batchNumber || !productName) return NextResponse.json({ error: 'batchNumber and productName required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "LotTrace"
       (id, "organizationId", "batchNumber", "productId", "productName", "supplierId", "supplierName",
        "receivedAt", "expiryDate", "patientId", "patientName", "dispensedAt", "dispensedBy", quantity, status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::timestamp,$9::timestamp,$10,$11,$12::timestamp,$13,$14,$15,$16,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, batchNumber, productId || null, productName, supplierId || null, supplierName || null,
       receivedAt || null, expiryDate || null, patientId || null, patientName || null,
       dispensedAt || null, dispensedBy || null, quantity || null, status || 'IN_STOCK', notes || null])
    return NextResponse.json({ trace: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[lottrace POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}