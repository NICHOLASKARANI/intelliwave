export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const sp = req.nextUrl.searchParams
    const orgId = session.organizationId
    const status = sp.get('status')
    const limit = Math.min(200, Math.max(1, parseInt(sp.get('limit') || '100', 10)))
    const offset = Math.max(0, parseInt(sp.get('offset') || '0', 10))
    const where = ['"organizationId" = $1']
    const params: any[] = [orgId]
    if (status) { params.push(status); where.push(`status = $${params.length}`) }
    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total FROM "Prescription" WHERE ${where.join(' AND ')}`, params)
    params.push(limit); params.push(offset)
    const rowsRes = await pool.query(
      `SELECT * FROM "Prescription" WHERE ${where.join(' AND ')}
       ORDER BY "createdAt" DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params)
    return NextResponse.json({ prescriptions: rowsRes.rows, total: countRes.rows[0].total })
  } catch (error: any) {
    console.error('[rx GET]', error?.message)
    return NextResponse.json({ error: 'Failed to load prescriptions' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { patientName, patientPhone, patientId, doctorName, doctorLicense, diagnosis, notes, items } = body || {}
    if (!patientName || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'patientName and at least one item required' }, { status: 400 })
    }
    const today = new Date()
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '')
    const seqRes = await pool.query(
      `SELECT COUNT(*)::int AS c FROM "Prescription" WHERE "organizationId" = $1 AND "prescriptionNumber" LIKE $2`,
      [session.organizationId, `RX-${dateStr}-%`])
    const seq = String(seqRes.rows[0].c + 1).padStart(4, '0')
    const prescriptionNumber = `RX-${dateStr}-${seq}`
    const id = require('crypto').randomUUID()

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const rxRes = await client.query(
        `INSERT INTO "Prescription"
         (id, "organizationId", "prescriptionNumber", "patientName", "patientPhone", "patientId",
          "doctorName", "doctorLicense", diagnosis, status, notes, "createdBy", "createdAt", "updatedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'PENDING',$10,$11,NOW(),NOW()) RETURNING *`,
        [id, session.organizationId, prescriptionNumber, patientName, patientPhone || null, patientId || null,
         doctorName || null, doctorLicense || null, diagnosis || null, notes || null, session.userId])

      for (const item of items) {
        await client.query(
          `INSERT INTO "PrescriptionItem"
           (id, "organizationId", "prescriptionId", "productId", "productName", quantity, dosage, instructions,
            "unitPrice", "lineTotal", "isControlled", "createdAt")
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW())`,
          [require('crypto').randomUUID(), session.organizationId, id,
           item.productId, item.productName, item.quantity,
           item.dosage || null, item.instructions || null,
           item.unitPrice || 0, (item.unitPrice || 0) * (item.quantity || 0),
           item.isControlled || false])
      }
      await client.query('COMMIT')
      return NextResponse.json({ prescription: rxRes.rows[0] }, { status: 201 })
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }
  } catch (error: any) {
    console.error('[rx POST]', error?.message)
    return NextResponse.json({ error: 'Failed to create prescription' }, { status: 500 })
  }
}