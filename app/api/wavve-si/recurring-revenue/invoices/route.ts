export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status'); const cycleId = req.nextUrl.searchParams.get('cycleId')
  const where = ['i."organizationId"=$1']; const params: any[] = [s.organizationId]
  if (status) { params.push(status); where.push(`i.status=$${params.length}`) }
  if (cycleId) { params.push(cycleId); where.push(`i."cycleId"=$${params.length}`) }
  const r = await pool.query(
    `SELECT i.*, c."customerId", p.name AS "planName"
     FROM "SubscriptionInvoice" i
     LEFT JOIN "SubscriptionCycle" c ON c.id = i."cycleId"
     LEFT JOIN "BillingPlan" p ON p.id = c."planId"
     WHERE ${where.join(' AND ')} ORDER BY i."issuedAt" DESC LIMIT 200`, params)
  return NextResponse.json({ invoices: r.rows })
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json()
    const { cycleId, subtotalKes, discountKes, taxKes, dueAt, notes } = b || {}
    if (!cycleId || subtotalKes == null) return NextResponse.json({ error: 'cycleId and subtotalKes required' }, { status: 400 })
    const cycle = await pool.query(`SELECT * FROM "SubscriptionCycle" WHERE id=$1 AND "organizationId"=$2`, [cycleId, s.organizationId])
    if (cycle.rows.length === 0) return NextResponse.json({ error: 'Cycle not found' }, { status: 404 })
    const total = Number(subtotalKes) - Number(discountKes || 0) + Number(taxKes || 0)
    const today = new Date(); const seq = String(Date.now()).slice(-6)
    const invoiceNumber = `SUB-${today.getFullYear()}${String(today.getMonth()+1).padStart(2,'0')}-${seq}`
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "SubscriptionInvoice"
       (id,"organizationId","cycleId","invoiceNumber","periodStart","periodEnd","subtotalKes","discountKes","taxKes","totalKes","amountPaidKes","currencyCode",status,"dueAt","issuedAt",notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,0,'KES','OPEN',$11,NOW(),$12) RETURNING *`,
      [id, s.organizationId, cycleId, invoiceNumber,
       cycle.rows[0].currentPeriodStart, cycle.rows[0].currentPeriodEnd,
       Number(subtotalKes), Number(discountKes || 0), Number(taxKes || 0), total,
       dueAt || new Date(Date.now() + 7 * 864e5), notes || null])
    return NextResponse.json({ invoice: r.rows[0] }, { status: 201 })
  } catch (e: any) { console.error('[invoice POST]', e?.message); return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id, status, amountPaidKes, paymentRef } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = [`status = $3`]; const vals: any[] = [id, s.organizationId, status]
    if (amountPaidKes != null) { vals.push(amountPaidKes); sets.push(`"amountPaidKes" = $${vals.length}`) }
    if (paymentRef) { vals.push(paymentRef); sets.push(`"paymentRef" = $${vals.length}`) }
    if (status === 'PAID') { sets.push(`"paidAt" = NOW()`) }
    const r = await pool.query(`UPDATE "SubscriptionInvoice" SET ${sets.join(', ')} WHERE id=$1 AND "organizationId"=$2 RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ invoice: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}