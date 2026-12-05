export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

const VALID = ['PENDING','RECEIVING','COMPLETED','CANCELLED']

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT r.*, w.name AS "warehouseName"
       FROM "WhseReceipt" r LEFT JOIN "Warehouse" w ON w.id = r."warehouseId"
       WHERE r.id = $1 AND r."organizationId" = $2`,
      [params.id, session.organizationId])
    if (res.rows.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const linesRes = await pool.query(
      `SELECT * FROM "WhseReceiptLine" WHERE "receiptId" = $1 ORDER BY "createdAt" ASC`, [params.id])
    return NextResponse.json({ receipt: res.rows[0], lines: linesRes.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { status, notes, lines } = body || {}
    if (status && !VALID.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })

    const sets: string[] = []; const vals: any[] = []
    if (status) { vals.push(status); sets.push(`status = $${vals.length}`) }
    if (notes !== undefined) { vals.push(notes); sets.push(`notes = $${vals.length}`) }
    if (sets.length === 0 && !lines) return NextResponse.json({ error: 'No fields' }, { status: 400 })
    sets.push(`"updatedAt" = NOW()`)
    vals.push(params.id); vals.push(session.organizationId)

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(
        `UPDATE "WhseReceipt" SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND "organizationId" = $${vals.length}`, vals)

      if (Array.isArray(lines)) {
        for (const l of lines) {
          if (!l.id) continue
          await client.query(
            `UPDATE "WhseReceiptLine" SET "quantityReceived" = $1, "binId" = $2, notes = $3 WHERE id = $4 AND "organizationId" = $5`,
            [l.quantityReceived || 0, l.binId || null, l.notes || null, l.id, session.organizationId])
        }
      }

      await client.query('COMMIT')
      const updated = await pool.query(`SELECT * FROM "WhseReceipt" WHERE id = $1`, [params.id])
      return NextResponse.json({ receipt: updated.rows[0] })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (error: any) {
    console.error('[receipt PATCH]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}