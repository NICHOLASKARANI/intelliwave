export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const r = await pool.query(
    `SELECT d.*, i."invoiceNumber", i."totalKes" FROM "DunningAttempt" d
     LEFT JOIN "SubscriptionInvoice" i ON i.id = d."invoiceId"
     WHERE d."organizationId"=$1 ORDER BY d."scheduledAt" DESC LIMIT 200`, [s.organizationId])
  return NextResponse.json({ attempts: r.rows })
}

export async function POST(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { cycleId, invoiceId, channel, amountKes, scheduledAt } = b || {}
    if (!cycleId || amountKes == null) return NextResponse.json({ error: 'cycleId and amountKes required' }, { status: 400 })
    const cycle = await pool.query(`SELECT * FROM "SubscriptionCycle" WHERE id=$1 AND "organizationId"=$2`, [cycleId, s.organizationId])
    if (cycle.rows.length === 0) return NextResponse.json({ error: 'Cycle not found' }, { status: 404 })
    const seq = await pool.query(`SELECT COUNT(*)::int AS c FROM "DunningAttempt" WHERE "cycleId"=$1`, [cycleId])
    const id = require('crypto').randomUUID()
    const r = await pool.query(
      `INSERT INTO "DunningAttempt"
       (id,"organizationId","cycleId","invoiceId","attemptNo",channel,status,"scheduledAt","amountKes","createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,'PENDING',$7,$8,NOW()) RETURNING *`,
      [id, s.organizationId, cycleId, invoiceId || null, seq.rows[0].c + 1,
       channel || 'MPESA', scheduledAt || new Date(), Number(amountKes)])
    return NextResponse.json({ attempt: r.rows[0] }, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest) {
  try {
    const s = await requireTenant(req); if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const b = await req.json(); const { id, status, paymentRef, failureReason, nextAttemptAt } = b || {}
    if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 })
    const sets: string[] = [`status = $3`, `"attemptedAt" = NOW()`]; const vals: any[] = [id, s.organizationId, status]
    if (paymentRef) { vals.push(paymentRef); sets.push(`"paymentRef" = $${vals.length}`) }
    if (failureReason) { vals.push(failureReason); sets.push(`"failureReason" = $${vals.length}`) }
    if (nextAttemptAt) { vals.push(nextAttemptAt); sets.push(`"nextAttemptAt" = $${vals.length}`) }
    const r = await pool.query(`UPDATE "DunningAttempt" SET ${sets.join(', ')} WHERE id=$1 AND "organizationId"=$2 RETURNING *`, vals)
    if (r.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ attempt: r.rows[0] })
  } catch (e: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}