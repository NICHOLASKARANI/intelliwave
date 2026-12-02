export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['"organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    const res = await pool.query(
      `SELECT * FROM "ProductRecall" WHERE ${where.join(' AND ')}
       ORDER BY "initiatedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ recalls: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { productId, productName, batchNumber, reason, severity, affectedQuantity, notes } = body || {}
    if (!productName || !reason) return NextResponse.json({ error: 'productName and reason required' }, { status: 400 })

    const today = new Date()
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "ProductRecall" WHERE "organizationId" = $1 AND "recallNumber" LIKE $2`,
      [session.organizationId, `RCL-${dateStr}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const recallNumber = `RCL-${dateStr}-${seq}`

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "ProductRecall"
       (id, "organizationId", "recallNumber", "productId", "productName", "batchNumber", reason, severity,
        "affectedQuantity", status, "initiatedBy", notes, "initiatedAt", "createdAt", "updatedAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'OPEN',$10,$11,NOW(),NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, recallNumber, productId || null, productName, batchNumber || null,
       reason, severity || 'MEDIUM', affectedQuantity || null, session.userId, notes || null])
    return NextResponse.json({ recall: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[recall POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}