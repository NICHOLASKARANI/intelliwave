export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['d."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`d.status = $${params.length}`) }

    const res = await pool.query(
      `SELECT d.*, w.name AS "warehouseName",
              (SELECT COUNT(*) FROM "WhseDispatchLine" l WHERE l."dispatchId" = d.id)::int AS "lineCount"
       FROM "WhseDispatch" d LEFT JOIN "Warehouse" w ON w.id = d."warehouseId"
       WHERE ${where.join(' AND ')}
       ORDER BY d."dispatchedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ dispatches: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { warehouseId, customerId, customerName, trackingNumber, carrier, notes, lines } = body || {}
    if (!lines || !Array.isArray(lines) || lines.length === 0) {
      return NextResponse.json({ error: 'lines required' }, { status: 400 })
    }

    const today = new Date()
    const year = today.getFullYear()
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "WhseDispatch" WHERE "organizationId" = $1 AND "dispatchNumber" LIKE $2`,
      [session.organizationId, `DSP-${year}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const dispatchNumber = `DSP-${year}-${seq}`

    const id = require('crypto').randomUUID()
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const dispatchRes = await client.query(
        `INSERT INTO "WhseDispatch"
         (id, "organizationId", "dispatchNumber", "warehouseId", "customerId", "customerName", "trackingNumber", carrier, status, notes, "dispatchedAt", "createdAt", "updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'PENDING',$9,NOW(),NOW(),NOW()) RETURNING *`,
        [id, session.organizationId, dispatchNumber, warehouseId || null, customerId || null, customerName || null,
         trackingNumber || null, carrier || null, notes || null])

      for (const l of lines) {
        await client.query(
          `INSERT INTO "WhseDispatchLine"
           (id, "organizationId", "dispatchId", "productId", "productName", sku, quantity, notes, "createdAt")
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW())`,
          [require('crypto').randomUUID(), session.organizationId, id, l.productId || null, l.productName,
           l.sku || null, l.quantity || 0, l.notes || null])
      }
      await client.query('COMMIT')
      return NextResponse.json({ dispatch: dispatchRes.rows[0] }, { status: 201 })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (error: any) {
    console.error('[dispatch POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}