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
      `SELECT p.*, w.name AS "warehouseName",
              (SELECT COUNT(*) FROM "WhsePickLine" l WHERE l."pickListId" = p.id)::int AS "lineCount"
       FROM "WhsePickList" p LEFT JOIN "Warehouse" w ON w.id = p."warehouseId"
       WHERE ${where.join(' AND ')}
       ORDER BY p."createdAt" DESC LIMIT 200`, params)
    return NextResponse.json({ pickLists: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { warehouseId, assignedTo, priority, notes, lines } = body || {}
    if (!lines || !Array.isArray(lines) || lines.length === 0) {
      return NextResponse.json({ error: 'lines required' }, { status: 400 })
    }

    const today = new Date()
    const year = today.getFullYear()
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "WhsePickList" WHERE "organizationId" = $1 AND "pickNumber" LIKE $2`,
      [session.organizationId, `PCK-${year}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const pickNumber = `PCK-${year}-${seq}`

    const id = require('crypto').randomUUID()
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const pickRes = await client.query(
        `INSERT INTO "WhsePickList"
         (id, "organizationId", "pickNumber", "warehouseId", "assignedTo", priority, status, notes, "createdAt", "updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,'PENDING',$7,NOW(),NOW()) RETURNING *`,
        [id, session.organizationId, pickNumber, warehouseId || null, assignedTo || null, priority || 'NORMAL', notes || null])

      for (const l of lines) {
        await client.query(
          `INSERT INTO "WhsePickLine"
           (id, "organizationId", "pickListId", "productId", "productName", sku, "binId", "quantityRequested", "quantityPicked", status, notes, "createdAt")
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,0,'PENDING',$9,NOW())`,
          [require('crypto').randomUUID(), session.organizationId, id, l.productId || null, l.productName,
           l.sku || null, l.binId || null, l.quantityRequested || 0, l.notes || null])
      }
      await client.query('COMMIT')
      return NextResponse.json({ pickList: pickRes.rows[0] }, { status: 201 })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (error: any) {
    console.error('[pick POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}