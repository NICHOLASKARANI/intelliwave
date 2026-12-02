export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/wavecore/db'
import { requireTenant } from '@/lib/wavecore/auth'

export async function GET(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const res = await pool.query(
      `SELECT * FROM "ColdChainLog" WHERE "organizationId" = $1
       ORDER BY "recordedAt" DESC LIMIT 200`, [session.organizationId])
    return NextResponse.json({ logs: res.rows })
  } catch (error: any) { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireTenant(req)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const body = await req.json()
    const { productId, productName, batchNumber, location, temperatureC, minAllowedC, maxAllowedC, notes } = body || {}
    if (!productName || temperatureC === undefined) {
      return NextResponse.json({ error: 'productName and temperatureC required' }, { status: 400 })
    }

    const temp = Number(temperatureC)
    const min = minAllowedC != null ? Number(minAllowedC) : null
    const max = maxAllowedC != null ? Number(maxAllowedC) : null
    const inRange = (min === null || temp >= min) && (max === null || temp <= max)

    const id = require('crypto').randomUUID()
    const res = await pool.query(
      `INSERT INTO "ColdChainLog"
       (id, "organizationId", "productId", "productName", "batchNumber", location, "temperatureC",
        "minAllowedC", "maxAllowedC", "isWithinRange", "recordedBy", notes, "recordedAt", "createdAt")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW(),NOW()) RETURNING *`,
      [id, session.organizationId, productId || null, productName, batchNumber || null, location || null,
       temp, min, max, inRange, session.userId, notes || null])
    return NextResponse.json({ log: res.rows[0] }, { status: 201 })
  } catch (error: any) {
    console.error('[coldchain POST]', error?.message)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}