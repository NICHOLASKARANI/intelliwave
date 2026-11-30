export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "ControlledDrugLog" WHERE "organizationId" = $1
       ORDER BY "loggedAt" DESC LIMIT 200`, [session.organizationId])
    return NextResponse.json({ logs: res.rows })
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { prescriptionId, productId, productName, quantity, action, patientName, dispensedBy, witnessedBy, notes } = body || {}
    if (!productId || !productName || !quantity || !action) {
      return NextResponse.json({ error: 'productId, productName, quantity, action required' }, { status: 400 })
    }
    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "ControlledDrugLog"
       (id, "organizationId", "prescriptionId", "productId", "productName", quantity, action,
        "patientName", "dispensedBy", "witnessedBy", notes, "loggedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW()) RETURNING *`,
      [id, session.organizationId, prescriptionId || null, productId, productName, quantity, action,
       patientName || null, dispensedBy || null, witnessedBy || null, notes || null])
    return NextResponse.json({ log: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[cdl POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}