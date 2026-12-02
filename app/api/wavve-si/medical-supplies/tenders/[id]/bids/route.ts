export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const tenderRes = await pool.query(
      `SELECT id, status FROM "MedicalTender" WHERE id = $1 AND "organizationId" = $2`,
      [params.id, session.organizationId])
    if (tenderRes.rows.length === 0) return NextResponse.json({ error: 'Tender not found' }, { status: 404 })
    if (!['PUBLISHED','EVALUATING'].includes(tenderRes.rows[0].status)) {
      return NextResponse.json({ error: 'Tender not accepting bids' }, { status: 400 })
    }

    const body = await req.json()
    const { supplierId, supplierName, bidAmount, currency, deliveryDays, complianceNotes, notes } = body || {}
    if (!supplierName || !bidAmount) return NextResponse.json({ error: 'supplierName and bidAmount required' }, { status: 400 })

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "TenderBid"
       (id, "organizationId", "tenderId", "supplierId", "supplierName", "bidAmount", currency, "deliveryDays", "complianceNotes", status, notes, "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'SUBMITTED',$10,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, params.id, supplierId || null, supplierName, bidAmount,
       currency || 'KES', deliveryDays || null, complianceNotes || null, notes || null])
    return NextResponse.json({ bid: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[bid POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}