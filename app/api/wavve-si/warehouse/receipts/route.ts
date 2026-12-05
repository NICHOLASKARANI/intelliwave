export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const status = req.nextUrl.searchParams.get('status')
    const where = ['r."organizationId" = $1']
    const params: any[] = [session.organizationId]
    if (status) { params.push(status); where.push(`r.status = $${params.length}`) }

    const res = await pool.query(
      `SELECT r.*, w.name AS "warehouseName",
              (SELECT COUNT(*) FROM "WhseReceiptLine" l WHERE l."receiptId" = r.id)::int AS "lineCount"
       FROM "WhseReceipt" r LEFT JOIN "Warehouse" w ON w.id = r."warehouseId"
       WHERE ${where.join(' AND ')}
       ORDER BY r."receivedAt" DESC LIMIT 200`, params)
    return NextResponse.json({ receipts: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { warehouseId, supplierId, supplierName, purchaseOrderId, notes, lines } = body || {}
    if (!lines || !Array.isArray(lines) || lines.length === 0) {
      return NextResponse.json({ error: 'lines required' }, { status: 400 })
    }

    const today = new Date()
    const year = today.getFullYear()
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "WhseReceipt" WHERE "organizationId" = $1 AND "receiptNumber" LIKE $2`,
      [session.organizationId, `RCV-${year}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const receiptNumber = `RCV-${year}-${seq}`

    const id = require('crypto').randomUUID()
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const receiptRes = await client.query(
        `INSERT INTO "WhseReceipt"
         (id, "organizationId", "receiptNumber", "warehouseId", "supplierId", "supplierName", "purchaseOrderId",
          "receivedBy", "receivedAt", status, notes, "createdAt", "updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW(),'PENDING',$9,NOW(),NOW()) RETURNING *`,
        [id, session.organizationId, receiptNumber, warehouseId || null, supplierId || null, supplierName || null,
         purchaseOrderId || null, session.userId, notes || null])

      for (const l of lines) {
        await client.query(
          `INSERT INTO "WhseReceiptLine"
           (id, "organizationId", "receiptId", "productId", "productName", sku, "quantityExpected", "quantityReceived", "binId", notes, "createdAt")
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())`,
          [require('crypto').randomUUID(), session.organizationId, id, l.productId || null, l.productName,
           l.sku || null, l.quantityExpected || 0, l.quantityReceived || 0, l.binId || null, l.notes || null])
      }
      await client.query('COMMIT')
      return NextResponse.json({ receipt: receiptRes.rows[0] }, { status: 201 })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (error: any) {
    console.error('[receipt POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}